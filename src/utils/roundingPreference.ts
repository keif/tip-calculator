import AsyncStorage from '@react-native-async-storage/async-storage';
import { ROUNDING_OPTIONS, ROUNDING_TARGET_OPTIONS, TIP_BASE_OPTIONS } from '../constants';
import { RoundingMode, RoundingTarget, TipBase } from '../types';

export interface RoundingPreference {
  mode: RoundingMode;
  target: RoundingTarget;
  tipBase: TipBase;
}

type Store = Pick<typeof AsyncStorage, 'getItem' | 'setItem'>;

const KEY = 'roundingPreference';

/**
 * The rounding and tip-on choices saved last time, or null on a first launch.
 * Unreadable rounding (a choice a later version removed, damaged storage)
 * counts as nothing saved; an unreadable tip-on choice falls back to before tax.
 */
export async function loadRoundingPreference(store: Store = AsyncStorage): Promise<RoundingPreference | null> {
  try {
    const saved = JSON.parse((await store.getItem(KEY)) ?? 'null');
    const mode = ROUNDING_OPTIONS.find((option) => option.value === saved?.mode)?.value;
    const target = ROUNDING_TARGET_OPTIONS.find((option) => option.value === saved?.target)?.value;
    const tipBase = TIP_BASE_OPTIONS.find((option) => option.value === saved?.tipBase)?.value ?? 'beforeTax';
    return mode && target ? { mode, target, tipBase } : null;
  } catch {
    return null;
  }
}

/** Best effort: failing to save only means the choice isn't remembered. */
export async function saveRoundingPreference(
  preference: RoundingPreference,
  store: Store = AsyncStorage,
): Promise<void> {
  try {
    await store.setItem(KEY, JSON.stringify(preference));
  } catch {
    // Nothing to tell the user; the calculator works the same either way.
  }
}
