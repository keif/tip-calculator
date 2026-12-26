import { describe, expect, it, jest } from '@jest/globals';
import { getLocales } from 'expo-localization';
import { cleanAmountInput, deviceMoneyLocale, moneyFormat } from '../money';

jest.mock('expo-localization', () => ({ getLocales: jest.fn(() => [{ languageTag: 'en-US' }]) }));
const locales = jest.mocked(getLocales);

// Intl uses non-breaking and narrow spaces; compare with plain ones.
const plain = (text: string) => text.replace(/[\u00a0\u202f]/g, ' ');

describe('moneyFormat', () => {
  it.each([
    ['en-US', 'USD', '$1,234.50', '$', true, '.'],
    ['de-DE', 'EUR', '1.234,50 €', '€', false, ','],
    ['en-GB', 'GBP', '£1,234.50', '£', true, '.'],
    ['fr-CH', 'CHF', "1'234.50 CHF", 'CHF', false, '.'],
    // No cents in yen, but the calculation works in cents, so show them.
    ['ja-JP', 'JPY', '￥1,234.50', '￥', true, '.'],
  ])('%s %s', (tag, currency, formatted, symbol, symbolFirst, decimal) => {
    const money = moneyFormat({ tag, currency });
    expect(plain(money.format(1234.5))).toBe(formatted);
    expect(money.symbol).toBe(symbol);
    expect(money.symbolFirst).toBe(symbolFirst);
    expect(money.decimal).toBe(decimal);
  });

  it('keeps a symbol with dots whole, and finds it after the amount', () => {
    const money = moneyFormat({ tag: 'ar-EG', currency: 'EGP' });
    expect(money.symbol).toBe('ج.م.');
    expect(money.symbolFirst).toBe(false);
    // Latin digits, to match the keypad.
    expect(money.format(12.5)).toMatch(/12\.50/);
  });

  it('never shows a negative zero', () => {
    const money = moneyFormat({ tag: 'en-US', currency: 'USD' });
    expect(money.format(-0)).toBe('$0.00');
    expect(money.format(-0.001)).toBe('$0.00');
  });

  it.each([
    ['not a tag', 'USD'],
    ['en-US', 'NOPE'],
    ['en-US', ''],
    ['<script>', 'EUR'],
  ])('falls back to US dollars for %p / %p', (tag, currency) => {
    expect(moneyFormat({ tag, currency }).format(5)).toBe('$5.00');
  });
});

describe('deviceMoneyLocale', () => {
  it('pairs the language with the region, and uses the region currency', () => {
    locales.mockReturnValueOnce([
      { languageTag: 'en-US', languageCode: 'en', regionCode: 'DE', currencyCode: 'EUR' },
    ] as unknown as ReturnType<typeof getLocales>);
    expect(deviceMoneyLocale()).toEqual({ tag: 'en-DE', currency: 'EUR' });
  });

  it('uses dollars when there is no currency', () => {
    locales.mockReturnValueOnce([
      { languageTag: 'fr-FR', languageCode: 'fr', regionCode: null, currencyCode: null },
    ] as unknown as ReturnType<typeof getLocales>);
    expect(deviceMoneyLocale()).toEqual({ tag: 'fr-FR', currency: 'USD' });
  });

  it('falls back to US dollars if the locale can not be read', () => {
    locales.mockImplementationOnce(() => {
      throw new Error('no native module');
    });
    expect(deviceMoneyLocale()).toEqual({ tag: 'en-US', currency: 'USD' });
  });
});

describe('cleanAmountInput', () => {
  it.each([
    ['', ''],
    ['12', '12'],
    ['12.5', '12.5'],
    ['12.50', '12.50'],
    ['12,50', '12.50'],
    ['12,', '12.'],
    [',5', '.5'],
    ['$12.50', '12.50'],
    ['1 234,50', '1234.50'],
    ['<b>12</b>', '12'],
    // Pasted amounts with thousands separators, in either style.
    ['$1,234.50', '1234.50'],
    ['1.234,50 €', '1234.50'],
    ['1,234,567', '1234567'],
    ["1'234.50", '1234.50'],
  ])('%p becomes %p', (typed, kept) => {
    expect(cleanAmountInput(typed)).toBe(kept);
  });

  // A third decimal, a second decimal point, or a short thousands group.
  it.each(['12.505', '12,505', '1.2.3', '1,2,3', '1.2,3', '12,50,', '12.5.', '1,23,456.00'])('rejects %p', (typed) => {
    expect(cleanAmountInput(typed)).toBeNull();
  });
});
