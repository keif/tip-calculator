# Saved receipts: plan

Keep scanned receipts on the phone, with their amounts, so they can be used for expenses.

## Decisions

| Question | Choice |
|---|---|
| Purpose | Expenses: photo, date, place, amounts, note, and export |
| Where | Inside the app, not the photo library |
| Default | Off. Asked once, after the first scan |
| Kept for | Until deleted |
| Final tip | The saved receipt follows the screen, and can be corrected later |
| Split bills | Counts one person's share, shows the full total, can be switched per receipt |
| Export | PDF and spreadsheet (CSV) |
| Shipping | Two releases: save, list and share one; then export several |

## How it works for the user

1. **First scan.** After "Use amounts", the app asks once: "Keep your receipts on this phone?"
   *Not now* deletes the photo, as today, and never asks again. *Keep receipts* saves this one and every later scan.
2. **Setting the tip.** Turning the coin, splitting, rounding or changing the tax updates the saved receipt.
3. **Finding receipts.** A "Receipts" link sits next to "Scan receipt" once the app has asked. The first link then
   shortens to "Scan", so the main screen gets no taller.
   It opens a list, newest first: place, date and the amount that counts. The on/off switch and "Delete all" are here too.
4. **One receipt.** Shows the photo and amounts. Place, note, tip and "my share / full total" can be edited. It can be shared or deleted.
5. **Export (second release).** Select receipts, then share a PDF or a spreadsheet.

Turning saving off keeps the receipts already saved. Deleting always asks first, because it can't be undone.

### When a receipt stops following the screen

Whichever comes first:

- another receipt is scanned
- the bill is typed over or cleared
- the app is closed
- its amounts are edited in the list
- three hours pass since the scan, so playing with the coin the next day can't change yesterday's receipt

## What gets stored

One folder per receipt in the app's Documents folder: `receipts/<id>/photo.jpg` and `receipts/<id>/receipt.json`.

```ts
interface SavedReceipt {
  version: 1;
  id: string;
  scannedAt: string;        // ISO date
  currency: string;         // at the time of the scan, e.g. "USD"
  bill: number;
  tax: number;
  tip: number;
  people: number;
  counts: 'share' | 'total';
  place: string;
  note: string;
}
```

- **Total and share are worked out, not stored,** so they can't disagree with the bill, tax and tip.
  The share rounds up to the next cent, using the same function as the main screen. The tip is stored exactly, not to the cent, or a share could come out a cent below the screen.
- **No database.** Separate files mean one damaged receipt can't take the rest with it, and they suit an iCloud backup later.
- **The JSON is written last.** A folder without one is an unfinished save, and is cleaned up at launch.
- **Photos are shrunk** to 2,000 pixels on the long side and re-encoded. That also drops the location that library photos can carry.

## Code changes

### Release 1: save, list, share one

| Part | Change |
|---|---|
| `modules/receipt-ocr` | `recognizeText` stops deleting the photo. New `savePhoto(from, to)` shrinks and writes it |
| `src/utils/savedReceipts.ts` | New. Save, update, list and delete, and `discardPhoto(uri)`, which deletes the picker's copy and only inside the app's caches. Skips unreadable files instead of failing |
| `src/utils/parseReceipt.ts` | New `guessPlace(rows)`: the first line that reads like a name, not an address, phone number or date. Empty when unsure |
| `src/hooks/useSavedReceipts.ts` | New. The on/off choice, the "asked" flag, and following the screen |
| `src/components/ReceiptScanner.tsx` | Passes the photo and place on confirm. Discards the photo on cancel, on failure and when saving is off |
| `src/components/ReceiptList.tsx`, `ReceiptDetail.tsx` | New, as modals like the scanner. No navigation library |
| `PRIVACY.md`, `README.md`, `CHANGELOG.md` | Updated in the same release |

New dependency: `expo-file-system`, which the app already ships as part of Expo. Sharing uses React Native's own `Share`.

### Release 2: export several

| Part | Change |
|---|---|
| `src/utils/exportReceipts.ts` | New. Builds the CSV text and the PDF's HTML |
| `src/components/ReceiptList.tsx` | Select mode, and Share as PDF or spreadsheet |

New dependency: `expo-print`, Expo's own package, for the PDF. On iOS it can't load local image files, so photos are embedded in the page.

- **PDF:** a table with date, place, note, amount that counts and full total, then one photo per page.
- **Totals are per currency.** Dollars and euros are never added together.
- **CSV:** plain numbers with a currency column, so it opens the same way in every region.

## Failures

- **Saving fails** (for example, storage is full): the calculator carries on, and one message says the receipt wasn't saved.
- **An update fails:** the last good version stays. Updates write a new file, then swap it in. If the app closes mid-swap, the new file is read instead.
- **The app closes mid-scan:** the leftover photo in caches is removed at the next launch.
- **Web and Android:** scanning isn't available there, so neither is this.

## Privacy

- `PRIVACY.md` now says the app deletes its copy of every photo. It has to say that receipts are kept on the phone if you turn saving on, and how to delete them.
- Files in Documents are part of a normal iPhone backup (iCloud or a computer) if the person has one. The policy has to say so. It also means receipts come back when someone restores a phone.
- The App Store answer "Data Not Collected" should still be right, because nothing is sent to us. Check it when submitting.

## Tests

- **Store:** save, update, list order, delete one, delete all, damaged JSON, missing photo, unknown version, unfinished save, storage failure.
- **Following:** each of the five stopping rules, and quick changes right before the app closes.
- **Place guess:** real receipt layouts, empty text, address first, and symbols only.
- **Amounts:** split shares, zero tax, zero tip, and a receipt saved in another currency.
- **Export:** HTML in a place or note is escaped. Spreadsheet formulas (`=`, `+`, `-`, `@`) are neutralised. Commas, quotes, line breaks and mixed currencies.
- **On a simulator:** first-scan question, both answers, relaunch, and delete. A 100-receipt PDF export, for memory.
- **On a phone:** a real camera scan and the saved file size.

## Order of work, release 1

1. Native photo save and discard, with today's behaviour unchanged.
2. The store and its tests.
3. The first-scan question and saving on confirm.
4. Following the screen.
5. The list and the detail screen.
6. Place guess, note and sharing.
7. Privacy policy, README, changelog and screenshots.

## Not included

- iCloud sync or backup by the app. It comes later and builds on these files.
- Changes made on the watch. A tip set there doesn't update the receipt on the phone.
- Categories, search, and reading line items.

## Release number

This doesn't depend on the tip jar. Whichever is ready first takes 1.3.0, and the other becomes 1.4.0.
