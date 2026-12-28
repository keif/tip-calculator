import { requireOptionalNativeModule } from 'expo';

export interface Tip {
  id: string;
  /** Formatted by the App Store in the user's currency, e.g. "$0.99". */
  price: string;
}

export interface TipJarModule {
  getTips(): Promise<Tip[]>;
  leaveTip(id: string): Promise<'thanks' | 'pending' | 'cancelled'>;
}

// Null where the native module isn't built in (web, Android, Jest).
export default requireOptionalNativeModule<TipJarModule>('TipJar');
