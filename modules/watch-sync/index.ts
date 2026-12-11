import { requireOptionalNativeModule } from 'expo';

export interface WatchSyncModule {
  sendReceipt(bill: number, tax: number): void;
}

// Null where the native module isn't built in (web, Android, Jest).
export default requireOptionalNativeModule<WatchSyncModule>('WatchSync');
