import { describe, expect, it, jest } from '@jest/globals';
import { sendReceiptToWatch } from '../sendReceiptToWatch';

function fakeWatch() {
  return { sendReceipt: jest.fn<(bill: number, tax: number) => void>() };
}

describe('sendReceiptToWatch', () => {
  it('sends the confirmed bill and tax as numbers', () => {
    const watch = fakeWatch();
    sendReceiptToWatch('42.75', '3.53', watch);
    expect(watch.sendReceipt).toHaveBeenCalledWith(42.75, 3.53);
  });

  it('sends a tax of 0 when the receipt had none', () => {
    for (const tax of ['', '0', '0.00', '-2', 'abc', 'Infinity', 'NaN']) {
      const watch = fakeWatch();
      sendReceiptToWatch('40.00', tax, watch);
      expect(watch.sendReceipt).toHaveBeenCalledWith(40, 0);
    }
  });

  it('sends nothing without a usable bill', () => {
    for (const bill of ['', '0', '0.00', '-5', 'abc', 'Infinity', '-Infinity', 'NaN', '<script>']) {
      const watch = fakeWatch();
      sendReceiptToWatch(bill, '3.20', watch);
      expect(watch.sendReceipt).not.toHaveBeenCalled();
    }
  });

  it('does nothing where the native module is missing (web, Android, Jest)', () => {
    expect(() => sendReceiptToWatch('42.75', '3.53', null)).not.toThrow();
  });

  it('never lets a watch failure break the phone flow', () => {
    const watch = {
      sendReceipt: jest.fn((_bill: number, _tax: number): void => {
        throw new Error('session not activated');
      }),
    };
    expect(() => sendReceiptToWatch('42.75', '3.53', watch)).not.toThrow();
  });
});
