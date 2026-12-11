import WatchSync, { WatchSyncModule } from '../../modules/watch-sync';

/**
 * Hands a receipt the user has just confirmed to the watch app, which opens
 * straight to the coin with it. Sending is best effort: without a paired watch
 * (or on web and Android) nothing happens, and a failure never reaches the
 * phone UI.
 */
export function sendReceiptToWatch(
  bill: string,
  tax: string,
  watch: Pick<WatchSyncModule, 'sendReceipt'> | null = WatchSync,
): void {
  const billAmount = parseFloat(bill);
  if (!watch || !Number.isFinite(billAmount) || billAmount <= 0) return;
  const taxAmount = parseFloat(tax);
  try {
    watch.sendReceipt(billAmount, Number.isFinite(taxAmount) && taxAmount > 0 ? taxAmount : 0);
  } catch {
    // The watch is a convenience; the bill is already filled in on the phone.
  }
}
