import AsyncStorage from '@react-native-async-storage/async-storage';

/** Whether scanned receipts are kept. 'unasked' until the first scan. */
export type SavingPreference = 'unasked' | 'on' | 'off';

const KEY = 'saveReceipts';

export async function loadSavingPreference(): Promise<SavingPreference> {
  try {
    const saved = await AsyncStorage.getItem(KEY);
    return saved === 'on' || saved === 'off' ? saved : 'unasked';
  } catch {
    return 'unasked';
  }
}

/** Best effort: failing to save only means the question comes up again. */
export async function storeSavingPreference(preference: 'on' | 'off'): Promise<void> {
  try {
    await AsyncStorage.setItem(KEY, preference);
  } catch {
    // Still applies until the app closes.
  }
}
