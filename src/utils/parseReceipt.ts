/** One piece of text read from a receipt photo, with its position as a
 *  fraction of the image (origin top-left), as the ReceiptOcr module returns it. */
export interface OcrBox {
  text: string;
  x: number;
  y: number;
  width: number;
  height: number;
}

/** What a receipt says, mapped onto the calculator's inputs. */
export interface ReceiptReading {
  /** Goes into Bill: the subtotal, or the total when there's no subtotal. */
  bill: number | null;
  /** Goes into Tax & fees: everything between subtotal and total. */
  tax: number | null;
  total: number | null;
  /** A tip or service charge already on the receipt, so the user isn't asked to tip twice. */
  gratuity: number | null;
  /** Amounts found on the receipt, largest first, for one-tap correction. */
  candidates: number[];
}

const MAX_CANDIDATES = 5;

/**
 * Vision often reads a receipt's label column and price column as separate
 * boxes. Put boxes whose vertical centres line up back on one row, left to right.
 * ponytail: assumes the photo is roughly level; a strongly tilted receipt splits
 * rows. Deskew from the box geometry if that turns up in practice.
 */
export function groupRows(boxes: OcrBox[]): string[] {
  const sorted = [...boxes].sort((a, b) => a.y + a.height / 2 - (b.y + b.height / 2));
  const rows: { centre: number; height: number; boxes: OcrBox[] }[] = [];
  for (const box of sorted) {
    const centre = box.y + box.height / 2;
    const row = rows[rows.length - 1];
    if (row && Math.abs(centre - row.centre) < row.height / 2) {
      row.boxes.push(box);
    } else {
      rows.push({ centre, height: box.height, boxes: [box] });
    }
  }
  return rows.map((row) =>
    row.boxes
      .sort((a, b) => a.x - b.x)
      .map((b) => b.text)
      .join(' '),
  );
}

// Letters OCR commonly reads in place of digits, fixed only inside tokens that
// already contain a digit, so words like "BOSS" are left alone.
const DIGIT_LOOKALIKES: Record<string, string> = { O: '0', o: '0', I: '1', l: '1', S: '5', B: '8' };

function repairDigits(row: string): string {
  return row
    .split(/(\s+)/)
    .map((token) =>
      /\d/.test(token) && /^[$€£]?[\dOoIlSB.,]+$/.test(token)
        ? token.replace(/[OoIlSB]/g, (c) => DIGIT_LOOKALIKES[c])
        : token,
    )
    .join('');
}

// A money amount always has exactly two decimals, which rules out dates
// (12.05.26), times, phone and card numbers, quantities and percentages.
// Either "." or "," may be the decimal separator; the other groups thousands.
const AMOUNT = /(?<![\d.,-])(\d{1,3}(?:[.,]\d{3})+|\d+)[.,](\d{2})(?![.,]?\d)(?!\s?%)/g;

/** Every positive money amount in one row of receipt text, left to right. */
export function parseAmounts(row: string): number[] {
  const amounts: number[] = [];
  for (const [, whole, cents] of repairDigits(row).matchAll(AMOUNT)) {
    const value = Number(`${whole.replace(/[.,]/g, '')}.${cents}`);
    if (value > 0) amounts.push(value);
  }
  return amounts;
}

const TOTAL = /t[o0]ta[l1]|amount due|balance due/;
const SUBTOTAL = /su[b8][\s-]*t[o0]ta[l1]|before tax|pre-?tax/;
const TOTAL_TAX = /t[o0]ta[l1] tax|tax t[o0]ta[l1]/;
// Whole words, so "Taxable Sales" (the base, not the tax) doesn't count.
const TAX = /\b(tax|taxes|vat|gst|hst|pst)\b/;
// "Tip" counts only at the start of a row ("Tip 8.00", "Tip (18%) 7.70"), so
// menu items like "Tri Tip" aren't read as a charge.
const GRATUITY = /gratuity|service (charge|fee)|^\s*(auto\s*)?tip\b|auto.?grat/;
const SUGGESTION = /suggest|tip guide/;
// Rows about how the bill was paid, or money off: never the amount to tip on.
const IGNORED =
  /\b(cash|change|tender(ed)?|paid|payment|visa|mastercard|amex|discover|debit|credit|card|savings?|saved|discount)\b/;

const toCents = (n: number) => Math.round(n * 100) / 100;

/**
 * Picks the bill and tax off a receipt's rows of text. Returns nulls rather
 * than guessing when no row is labelled; the confirm sheet then offers the
 * candidates instead.
 */
export function parseReceipt(rows: string[]): ReceiptReading {
  const totals: number[] = [];
  const candidates = new Set<number>();
  let subtotal: number | null = null;
  let taxSum = 0;
  let totalTax: number | null = null;
  let gratuity: number | null = null;
  let inSuggestions = false;

  for (const raw of rows) {
    const row = raw.toLowerCase();
    // Suggested-tip tables ("18% Tip 7.70 Total 53.98") list totals the
    // customer hasn't chosen; skip them, header and all. A charged tip
    // ("Auto Tip 18% 18.00") has no total on its row, so it's kept.
    if (SUGGESTION.test(row)) {
      inSuggestions = true;
      continue;
    }
    if (row.includes('%')) {
      if (inSuggestions || (/\btip\b/.test(row) && TOTAL.test(row))) continue;
    } else if (parseAmounts(raw).length > 0) {
      // The table ends at the next priced row without a %; a column heading
      // like "Percent Tip Amount" doesn't end it.
      inSuggestions = false;
    }
    if (IGNORED.test(row)) continue;

    const amounts = parseAmounts(raw);
    if (amounts.length === 0) continue;
    amounts.forEach((a) => candidates.add(a));
    // The price sits at the right-hand end of a receipt row.
    const amount = amounts[amounts.length - 1];

    // Order matters: "Subtotal (before tax)" and "Total incl. VAT" both
    // mention tax but aren't tax rows.
    if (SUBTOTAL.test(row)) {
      subtotal = Math.max(subtotal ?? 0, amount);
    } else if (TOTAL_TAX.test(row)) {
      totalTax = amount;
    } else if (TAX.test(row) && !TOTAL.test(row)) {
      taxSum += amount;
    } else if (GRATUITY.test(row) && !TOTAL.test(row)) {
      // "Total before tip" / "Total incl. gratuity" are totals, not charges.
      // A service charge and a gratuity can both be on the bill.
      gratuity = toCents((gratuity ?? 0) + amount);
    } else if (TOTAL.test(row)) {
      totals.push(amount);
    }
  }

  // Several totals usually means one before and one after a tip or charge;
  // the largest is what's owed.
  const total = totals.length > 0 ? Math.max(...totals) : null;
  const tax = totalTax ?? (taxSum > 0 ? toCents(taxSum) : null);
  // A subtotal above the total is a misread digit, not a discount.
  if (subtotal !== null && total !== null && subtotal > total) subtotal = null;

  let bill: number | null = null;
  let fees: number | null = null;
  if (subtotal !== null) {
    bill = subtotal;
    // Without a total, add up what we recognised: a charged tip or service
    // charge is owed too, and the sheet warns about it.
    fees =
      total !== null
        ? toCents(total - subtotal)
        : tax !== null || gratuity !== null
          ? toCents((tax ?? 0) + (gratuity ?? 0))
          : null;
  } else if (total !== null) {
    // Back the subtotal out of the total: tax and any charged tip or service
    // charge are owed but not tipped on.
    const notTipped = tax !== null || gratuity !== null ? toCents((tax ?? 0) + (gratuity ?? 0)) : null;
    if (notTipped !== null && notTipped < total) {
      bill = toCents(total - notTipped);
      fees = notTipped;
    } else {
      bill = total;
    }
  }

  return {
    bill,
    tax: fees,
    total,
    gratuity,
    candidates: [...candidates].sort((a, b) => b - a).slice(0, MAX_CANDIDATES),
  };
}

const PLACE_ROWS = 5;
// Lines above the items that aren't the name: addresses, phone numbers, dates,
// web addresses, and the receipt's own headings.
const NOT_A_PLACE = [
  /^\s*\d{2,}\s/,
  /\b(street|st|avenue|ave|road|rd|boulevard|blvd|drive|dr|lane|ln|highway|hwy|suite|ste)\b\.?\s*(#?\d+|,|$)/i,
  /\b[A-Z]{2}\.?,?\s+\d{5}\b/,
  /\d{3}[\s).-]+\d{3}[\s.-]+\d{4}/,
  /\d{1,4}[/.-]\d{1,2}[/.-]\d{1,4}/,
  /\d:\d{2}/,
  /www\.|https?:|\.com\b|@/i,
  /^\W*(welcome|thank|guest|customer|receipt|invoice|check|order|table|server|cashier|host|date|time|tel|phone|dine|take|to go|copy)\b/i,
];

/**
 * The restaurant's name: the first line at the top that reads like one, or ''
 * when nothing does. Only a starting point, since the user can change it.
 */
export function guessPlace(rows: string[]): string {
  for (const row of rows.slice(0, PLACE_ROWS)) {
    // Names come before the items.
    if (parseAmounts(row).length > 0) return '';
    const letters = row.match(/\p{L}/gu)?.length ?? 0;
    const digits = row.match(/\d/g)?.length ?? 0;
    if (letters < 3 || digits >= letters || NOT_A_PLACE.some((pattern) => pattern.test(row))) continue;
    return row.replace(/^[^\p{L}\d]+|[^\p{L}\d.!)]+$/gu, '').slice(0, 60);
  }
  return '';
}
