import { requireOptionalNativeModule } from 'expo';
import type { OcrBox } from '../../src/utils/parseReceipt';

interface ReceiptOcrModule {
  recognizeText(uri: string): Promise<OcrBox[]>;
  /** Saves a smaller JPEG copy, without the original's metadata. */
  savePhoto(from: string, to: string): Promise<void>;
}

// Null where the native module isn't built in (web, Android, Jest), so the
// app can hide scanning instead of crashing.
export default requireOptionalNativeModule<ReceiptOcrModule>('ReceiptOcr');
