import { useEffect, useRef, useState } from 'react';
import { Alert } from 'react-native';
import ReceiptOcr from '../../modules/receipt-ocr';
import { deviceMoneyLocale } from '../utils/money';
import {
  cleanUpReceipts,
  discardPhoto,
  saveReceipt,
  updateReceipt,
} from '../utils/savedReceipts';
import { loadSavingPreference, SavingPreference, storeSavingPreference } from '../utils/savingPreference';

/** A receipt whose amounts the user has just confirmed. */
export interface ConfirmedScan {
  photo: string;
  place: string;
  bill: number;
}

/** What's on the calculator that a saved receipt keeps up with. */
interface ScreenAmounts {
  tax: number;
  tip: number;
  people: number;
}

interface Following {
  /** Null until the photo and details are saved. */
  id: string | null;
  amounts: ScreenAmounts;
  until: number;
}

// Playing with the coin the next day shouldn't change yesterday's receipt.
const FOLLOW_FOR_MS = 3 * 60 * 60 * 1000;

const askToSave = () =>
  new Promise<'on' | 'off'>((resolve) =>
    Alert.alert(
      'Keep your receipts on this phone?',
      'Each receipt you scan is saved in the app with its bill, tip and total. You can change this in Receipts.',
      [
        { text: 'Not now', style: 'cancel', onPress: () => resolve('off') },
        { text: 'Keep receipts', onPress: () => resolve('on') },
      ],
    ),
  );

/**
 * Saves scanned receipts when the user wants that. A receipt is saved before
 * the tip is chosen, so it then follows the calculator until `stopFollowing`,
 * another scan, or a few hours pass.
 */
export function useSavedReceipts({ tax, tip, people }: ScreenAmounts) {
  const [preference, setPreferenceState] = useState<SavingPreference>('unasked');
  const [scan, setScan] = useState<ConfirmedScan | null>(null);
  const following = useRef<Following | null>(null);
  const loading = useRef<Promise<SavingPreference> | null>(null);
  // The latest choice, for saves that are already under way.
  const chosen = useRef<'on' | 'off' | null>(null);

  useEffect(() => {
    if (!ReceiptOcr) return;
    cleanUpReceipts();
    loading.current = loadSavingPreference();
    loading.current.then((saved) => setPreferenceState(chosen.current ?? saved));
  }, []);

  const setPreference = (next: 'on' | 'off') => {
    chosen.current = next;
    setPreferenceState(next);
    storeSavingPreference(next);
  };

  // Runs once the calculator shows the scanned bill, so the tip belongs to it.
  useEffect(() => {
    if (!scan) return;
    const current: Following = { id: null, amounts: { tax, tip, people }, until: Date.now() + FOLLOW_FOR_MS };
    following.current = current;

    const save = async () => {
      try {
        let wanted = chosen.current ?? (await loading.current);
        if (wanted !== 'on' && wanted !== 'off') {
          wanted = await askToSave();
          setPreference(wanted);
        }
        if (wanted === 'off') {
          if (following.current === current) following.current = null;
          return;
        }
        const started = current.amounts;
        const saved = await saveReceipt(scan.photo, {
          scannedAt: new Date().toISOString(),
          currency: deviceMoneyLocale().currency,
          bill: scan.bill,
          place: scan.place,
          ...started,
        });
        current.id = saved.id;
        // The coin may have turned while the photo was being saved.
        if (current.amounts !== started) updateReceipt(saved.id, current.amounts);
      } catch {
        if (following.current === current) following.current = null;
        Alert.alert("Receipt wasn't saved", 'The amounts are still filled in. Check that your phone has free space.');
      } finally {
        discardPhoto(scan.photo);
      }
    };
    save();
    // Only a new scan starts a save; the effect below handles later changes.
  }, [scan]);

  useEffect(() => {
    const current = following.current;
    if (!current) return;
    if (Date.now() > current.until) {
      following.current = null;
      return;
    }
    const amounts = { tax, tip, people };
    current.amounts = amounts;
    if (!current.id) return;
    try {
      // Null means it was deleted from the list.
      if (!updateReceipt(current.id, amounts)) following.current = null;
    } catch {
      // The last saved version stays, and the next change tries again.
    }
  }, [tax, tip, people]);

  return {
    preference,
    setPreference,
    /** Call together with filling in the bill and tax. */
    confirmScan: setScan,
    /** The screen no longer shows this receipt. With an id, only if it's that one. */
    stopFollowing: (id?: string) => {
      if (id === undefined || following.current?.id === id) following.current = null;
    },
  };
}
