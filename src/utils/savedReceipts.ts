import { Directory, File, Paths } from 'expo-file-system';
import ReceiptOcr from '../../modules/receipt-ocr';
import { ceilToCent } from './calculateTip';

export interface SavedReceipt {
  version: 1;
  id: string;
  /** ISO date. */
  scannedAt: string;
  /** ISO 4217 code at the time of the scan, e.g. 'USD'. */
  currency: string;
  bill: number;
  tax: number;
  /** Exact, not rounded to the cent, so shares match what the screen showed. */
  tip: number;
  people: number;
  /** Which amount is the expense: one person's share or the full total. */
  counts: 'share' | 'total';
  place: string;
  note: string;
}

export type ReceiptChanges = Partial<Pick<SavedReceipt, 'tax' | 'tip' | 'people' | 'counts' | 'place' | 'note'>>;

// One folder per receipt, so a damaged one can't take the rest with it. The
// app's folder moves between updates, so work paths out each time.
const receiptsFolder = () => new Directory(Paths.document, 'receipts');
const receiptFolder = (id: string) => new Directory(receiptsFolder(), id);
const photoFile = (id: string) => new File(receiptFolder(id), 'photo.jpg');
const detailsFile = (id: string) => new File(receiptFolder(id), 'receipt.json');
const nextDetailsFile = (id: string) => new File(receiptFolder(id), 'receipt.next.json');

const isAmount = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value) && value >= 0;

function parseDetails(file: File, id: string): SavedReceipt | null {
  try {
    const saved = JSON.parse(file.textSync());
    const usable =
      saved?.version === 1 &&
      typeof saved.scannedAt === 'string' &&
      !Number.isNaN(Date.parse(saved.scannedAt)) &&
      typeof saved.currency === 'string' &&
      isAmount(saved.bill) &&
      isAmount(saved.tax) &&
      isAmount(saved.tip) &&
      Number.isInteger(saved.people) &&
      saved.people >= 1;
    if (!usable) return null;
    return {
      version: 1,
      id,
      scannedAt: saved.scannedAt,
      currency: saved.currency,
      bill: saved.bill,
      tax: saved.tax,
      tip: saved.tip,
      people: saved.people,
      counts: saved.counts === 'total' ? 'total' : 'share',
      place: typeof saved.place === 'string' ? saved.place : '',
      note: typeof saved.note === 'string' ? saved.note : '',
    };
  } catch {
    return null;
  }
}

// The next version is only left behind when the app closed mid-update.
const readReceipt = (id: string) => parseDetails(detailsFile(id), id) ?? parseDetails(nextDetailsFile(id), id);

/**
 * Replacing a file isn't crash-proof here, so write the new version next to
 * the old one first: at every moment one of the two is whole.
 */
function writeReceipt(receipt: SavedReceipt): void {
  // After an interrupted update the next version may be the only whole one.
  // Put it in place before writing over it.
  if (!parseDetails(detailsFile(receipt.id), receipt.id) && nextDetailsFile(receipt.id).exists) {
    nextDetailsFile(receipt.id).moveSync(detailsFile(receipt.id), { overwrite: true });
  }
  const next = nextDetailsFile(receipt.id);
  next.writeSync(JSON.stringify(receipt));
  next.moveSync(detailsFile(receipt.id), { overwrite: true });
}

/** Saves a smaller copy of the photo, then the details. Leaves nothing behind if it fails. */
export async function saveReceipt(
  photo: string,
  details: Omit<SavedReceipt, 'version' | 'id' | 'counts' | 'note'>,
): Promise<SavedReceipt> {
  if (!ReceiptOcr) throw new Error('Saving receipts needs the iOS app.');
  const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const receipt: SavedReceipt = { version: 1, id, counts: 'share', note: '', ...details };
  try {
    receiptFolder(id).create({ intermediates: true });
    await ReceiptOcr.savePhoto(photo, photoFile(id).uri);
    writeReceipt(receipt);
    return receipt;
  } catch (error) {
    deleteReceipt(id);
    throw error;
  }
}

/** Changes a saved receipt. Returns null if it's no longer there. */
export function updateReceipt(id: string, changes: ReceiptChanges): SavedReceipt | null {
  const saved = readReceipt(id);
  if (!saved) return null;
  const receipt = { ...saved, ...changes };
  writeReceipt(receipt);
  return receipt;
}

/** Every readable receipt, newest first. */
export function listReceipts(): SavedReceipt[] {
  const folder = receiptsFolder();
  if (!folder.exists) return [];
  return folder
    .list()
    .flatMap((entry) => (entry instanceof Directory ? (readReceipt(entry.name) ?? []) : []))
    .sort((a, b) => Date.parse(b.scannedAt) - Date.parse(a.scannedAt) || b.id.localeCompare(a.id));
}

/** Whether anything is stored, including receipts that can't be read. */
export function hasStoredReceipts(): boolean {
  try {
    const folder = receiptsFolder();
    return folder.exists && folder.list().length > 0;
  } catch {
    // Can't tell, so still offer to delete.
    return true;
  }
}

export function deleteReceipt(id: string): void {
  const folder = receiptFolder(id);
  if (folder.exists) folder.delete();
}

/** Deletes everything, including receipts that can't be read. */
export function deleteAllReceipts(): void {
  const folder = receiptsFolder();
  if (folder.exists) folder.delete();
}

/** Where the photo is, or null if it's missing. */
export function receiptPhoto(id: string): string | null {
  const photo = photoFile(id);
  return photo.exists ? photo.uri : null;
}

/** Deletes the image picker's copy of a photo. Never touches other files. */
export function discardPhoto(uri: string): void {
  try {
    const photo = new File(uri);
    if (photo.uri.startsWith(Paths.cache.uri) && photo.exists) photo.delete();
  } catch {
    // Cleaned up at the next launch instead.
  }
}

/** Clears what's left if the app closed mid-scan or mid-save. Run at launch, before any scan. */
export function cleanUpReceipts(): void {
  try {
    const picked = new Directory(Paths.cache, 'ImagePicker');
    if (picked.exists) picked.delete();
    const folder = receiptsFolder();
    if (!folder.exists) return;
    for (const entry of folder.list()) {
      // No details at all means the save never finished. Damaged details stay.
      if (
        entry instanceof Directory &&
        !detailsFile(entry.name).exists &&
        !nextDetailsFile(entry.name).exists
      ) {
        entry.delete();
      }
    }
  } catch {
    // Only tidying; try again at the next launch.
  }
}

/**
 * The amounts worked out from a receipt. `counted` is the expense. The total
 * isn't rounded: formatting it the way the calculator does shows the same cent.
 */
export function receiptAmounts({ bill, tax, tip, people, counts }: SavedReceipt) {
  const total = bill + tax + tip;
  // Split the way the calculator does: each share rounds up to the cent.
  const share = people === 1 ? total : ceilToCent(total / people);
  return { total, share, counted: counts === 'share' ? share : total };
}
