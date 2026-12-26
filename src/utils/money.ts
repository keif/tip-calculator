import { getLocales } from 'expo-localization';

export interface MoneyLocale {
  /** BCP 47 tag whose number style to use, e.g. 'en-US' or 'en-DE'. */
  tag: string;
  /** ISO 4217 code, e.g. 'USD'. */
  currency: string;
}

const FALLBACK: MoneyLocale = { tag: 'en-US', currency: 'USD' };

/**
 * The phone's language and region, with the region's currency. iOS formats
 * numbers by region (English in Germany writes 1.234,50 €), so the tag pairs
 * the language with the region rather than using the language's own region.
 */
export function deviceMoneyLocale(): MoneyLocale {
  try {
    const [locale] = getLocales();
    const tag =
      locale.languageCode && locale.regionCode
        ? `${locale.languageCode}-${locale.regionCode}`
        : locale.languageTag;
    return { tag, currency: locale.currencyCode || FALLBACK.currency };
  } catch {
    return FALLBACK;
  }
}

function numberFormat({ tag, currency }: MoneyLocale): Intl.NumberFormat {
  const options = { style: 'currency', currency, minimumFractionDigits: 2, maximumFractionDigits: 2 } as const;
  try {
    // Latin digits, so amounts match what the keypad types.
    return new Intl.NumberFormat(`${tag}-u-nu-latn`, options);
  } catch {
    return new Intl.NumberFormat(FALLBACK.tag, { ...options, currency: FALLBACK.currency });
  }
}

/**
 * Formats amounts in the local currency. Always two decimals, even for
 * currencies without cents, because the calculation works in cents.
 */
export function moneyFormat(locale: MoneyLocale) {
  const formatter = numberFormat(locale);
  // Spaces and the invisible marks some locales use for text direction.
  const padding = /^[\s\u200e\u200f]+|[\s\u200e\u200f]+$/g;
  const zero = formatter.format(0).replace(padding, '');
  const symbol = zero.replace(/0[.,]00/, '').replace(padding, '');
  const oneAndAHalf = formatter.format(1.5);
  return {
    // Anything that rounds to 0.00 shows as 0, never "-$0.00".
    format: (amount: number) => formatter.format(Math.abs(amount) < 0.005 ? 0 : amount),
    symbol,
    /** Whether the symbol goes before the amount ("$12.50") or after it ("12,50 €"). */
    symbolFirst: !/^\d/.test(zero),
    decimal: oneAndAHalf[oneAndAHalf.indexOf('5') - 1],
  };
}

export const money = moneyFormat(deviceMoneyLocale());

/**
 * Cleans what's typed or pasted into an amount field into a plain "12.50"
 * string, or returns null to reject the change. Accepts a comma as the decimal
 * point, since that's what the keypad types in much of the world, and pasted
 * amounts with thousands separators in either style ("1,234.50", "1.234,50").
 */
export function cleanAmountInput(text: string): string | null {
  const parts = text.replace(/[^0-9.,]/g, '').split(/[.,]/);
  if (parts.length === 1) return parts[0];
  const last = parts[parts.length - 1];
  if (parts.length > 2) {
    // Separators before the last one only group thousands, so each group is
    // three digits. Anything else, like a second decimal point, is rejected.
    if (parts.slice(1, -1).some((group) => group.length !== 3)) return null;
    // "1,234,567": every separator groups thousands.
    if (last.length === 3) return parts.join('');
  }
  if (last.length > 2) return null;
  return `${parts.slice(0, -1).join('')}.${last}`;
}
