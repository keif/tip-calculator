import TipJar, { Tip, TipJarModule } from '../../modules/tip-jar';

/** The tips on offer, or none when the store can't be reached, which hides the tip jar. */
export async function loadTips(store: Pick<TipJarModule, 'getTips'> | null = TipJar): Promise<Tip[]> {
  try {
    return (await store?.getTips()) ?? [];
  } catch {
    return [];
  }
}

/** Buys a tip through the App Store. Never throws; a problem comes back as 'failed'. */
export async function leaveTip(
  id: string,
  store: Pick<TipJarModule, 'leaveTip'> | null = TipJar,
): Promise<'thanks' | 'pending' | 'cancelled' | 'failed'> {
  try {
    return (await store?.leaveTip(id)) ?? 'failed';
  } catch {
    return 'failed';
  }
}
