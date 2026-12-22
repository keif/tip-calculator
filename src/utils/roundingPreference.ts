import AsyncStorage from '@react-native-async-storage/async-storage';
import { ROUNDING_OPTIONS, ROUNDING_TARGET_OPTIONS } from '../constants';
import { RoundingMode, RoundingTarget } from '../types';

export interface RoundingPreference {
  mode: RoundingMode;
  target: RoundingTarget;
}

type Store = Pick<typeof AsyncStorage, 'getItem' | 'setItem'>;

const KEY = 'roundingPreference';

/**
 * The rounding choice saved last time, or null on a first launch. Anything
 * unreadable (a choice a later version removed, damaged storage) counts as
 * nothing saved, so the app falls back to its defaults.
 */
export async function loadRoundingPreference(store: Store = AsyncStorage): Promise<RoundingPreference | null> {
  try {
    const saved = JSON.parse((await store.getItem(KEY)) ?? 'null');
    const mode = ROUNDING_OPTIONS.find((option) => option.value === saved?.mode)?.value;
    const target = ROUNDING_TARGET_OPTIONS.find((option) => option.value === saved?.target)?.value;
    return mode && target ? { mode, target } : null;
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
