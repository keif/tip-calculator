import { describe, expect, it } from '@jest/globals';
import { RoundingMode, RoundingTarget, TipBase } from '../../types';
import { calculateTip } from '../calculateTip';

// Mirrors the table in TESTCASES.md row for row. Add or change a row there
// first; TipCalculator.swift must satisfy the same table.
type Row = [number, string, number, number, RoundingTarget, RoundingMode, number, number, number];
const CASES: Row[] = [
  // #   bill      tip% ppl target    mode        tip    total   each
  [1, '40.00', 20, 1, 'tip', 'none', 8.0, 48.0, 48.0],
  [2, '40.00', 18, 1, 'tip', 'none', 7.2, 47.2, 47.2],
  [3, '40.00', 18, 1, 'tip', 'up', 8.0, 48.0, 48.0],
  [4, '40.00', 18, 1, 'tip', 'down', 7.0, 47.0, 47.0],
  [5, '40.00', 18, 1, 'tip', 'standard', 7.0, 47.0, 47.0],
  [6, '40.00', 19, 1, 'tip', 'standard', 8.0, 48.0, 48.0],
  [7, '42.75', 20, 1, 'total', 'none', 8.55, 51.3, 51.3],
  [8, '42.75', 20, 1, 'total', 'up', 9.25, 52.0, 52.0],
  [9, '42.75', 20, 1, 'total', 'down', 8.25, 51.0, 51.0],
  [10, '42.75', 20, 1, 'total', 'standard', 8.25, 51.0, 51.0],
  [11, '50.40', 0, 1, 'total', 'up', 0.0, 50.4, 50.4],
  [12, '5.90', 1, 1, 'total', 'down', 0.0, 5.9, 5.9],
  [13, '100.00', 0, 1, 'tip', 'up', 0.0, 100.0, 100.0],
  [14, '', 20, 1, 'tip', 'none', 0.0, 0.0, 0.0],
  [15, '42.75', 20, 3, 'total', 'none', 8.55, 51.3, 17.1],
  [16, '42.75', 20, 3, 'total', 'up', 9.25, 52.0, 17.34],
  [17, '100.00', 18, 3, 'tip', 'none', 18.0, 118.0, 39.34],
  [18, '42.75', 20, 3, 'person', 'up', 11.25, 54.0, 18.0],
  [19, '42.75', 20, 3, 'person', 'down', 8.25, 51.0, 17.0],
  [20, '42.75', 20, 2, 'person', 'standard', 9.25, 52.0, 26.0],
  [21, '42.75', 20, 3, 'person', 'none', 8.55, 51.3, 17.1],
  [22, '5.90', 1, 2, 'person', 'down', 0.0, 5.9, 2.95],
  [23, '50.40', 0, 4, 'person', 'up', 0.0, 50.4, 12.6],
  [24, '', 20, 3, 'person', 'up', 0.0, 0.0, 0.0],
  [25, '40.00', 20, 0, 'tip', 'none', 8.0, 48.0, 48.0],
];

// Floating point: 40 * 0.18 is 7.200000000000001, so compare to 9 decimals.
const DIGITS = 9;

describe('calculateTip — TESTCASES.md contract', () => {
  it.each(CASES)(
    'row %i: bill %p @ %i%% ÷ %i, round %s/%s → tip %d, total %d, each %d',
    (_row, bill, pct, people, target, mode, expectedTip, expectedTotal, expectedEach) => {
      const result = calculateTip(bill, pct, mode, target, people);
      expect(result.tipAmount).toBeCloseTo(expectedTip, DIGITS);
      expect(result.totalAmount).toBeCloseTo(expectedTotal, DIGITS);
      expect(result.perPersonAmount).toBeCloseTo(expectedEach, DIGITS);
    },
  );

  it('defaults to 1 person when people is omitted', () => {
    expect(calculateTip('40.00', 20, 'none', 'tip')).toEqual(
      calculateTip('40.00', 20, 'none', 'tip', 1),
    );
  });
});

// TESTCASES.md rows 26–37: tax & fees. Rows 33–37 tip after tax.
type TaxRow = [number, string, string, number, number, RoundingTarget, RoundingMode, number, number, number, TipBase];
const TAX_CASES: TaxRow[] = [
  // #   bill      tax     tip% ppl target    mode    tip    total   each
  [26, '40.00', '3.20', 20, 1, 'tip', 'none', 8.0, 51.2, 51.2, 'beforeTax'],
  [27, '42.75', '3.53', 20, 1, 'total', 'up', 8.72, 55.0, 55.0, 'beforeTax'],
  [28, '42.75', '3.53', 20, 3, 'person', 'up', 10.72, 57.0, 19.0, 'beforeTax'],
  [29, '50.40', '4.00', 0, 1, 'total', 'up', 0.0, 54.4, 54.4, 'beforeTax'],
  [30, '5.90', '0.50', 1, 1, 'total', 'down', 0.0, 6.4, 6.4, 'beforeTax'],
  [31, '100.00', '8.25', 18, 3, 'tip', 'none', 18.0, 126.25, 42.09, 'beforeTax'],
  [32, '5.90', '0.50', 1, 2, 'person', 'down', 0.0, 6.4, 3.2, 'beforeTax'],
  [33, '40.00', '3.20', 20, 1, 'tip', 'none', 8.64, 51.84, 51.84, 'afterTax'],
  [34, '42.75', '3.53', 20, 1, 'total', 'up', 9.72, 56.0, 56.0, 'afterTax'],
  [35, '42.75', '3.53', 20, 3, 'person', 'down', 7.72, 54.0, 18.0, 'afterTax'],
  [36, '100.00', '8.25', 18, 3, 'tip', 'none', 19.485, 127.735, 42.58, 'afterTax'],
  [37, '40.00', '0.00', 20, 1, 'tip', 'none', 8.0, 48.0, 48.0, 'afterTax'],
];

describe('calculateTip — tax & fees (TESTCASES.md rows 26–37)', () => {
  it.each(TAX_CASES)(
    'row %i: bill %p + tax %p @ %i%% ÷ %i, round %s/%s → tip %d, total %d, each %d',
    (_row, bill, tax, pct, people, target, mode, expectedTip, expectedTotal, expectedEach, tipBase) => {
      const result = calculateTip(bill, pct, mode, target, people, tax, tipBase);
      expect(result.tipAmount).toBeCloseTo(expectedTip, DIGITS);
      expect(result.totalAmount).toBeCloseTo(expectedTotal, DIGITS);
      expect(result.perPersonAmount).toBeCloseTo(expectedEach, DIGITS);
    },
  );

  it.each(['', '0', 'abc', '-5'])('treats tax %p as 0', (tax) => {
    expect(calculateTip('42.75', 20, 'up', 'person', 3, tax)).toEqual(
      calculateTip('42.75', 20, 'up', 'person', 3),
    );
  });

  it('tips on the tax only after tax', () => {
    expect(calculateTip('40.00', 20, 'none', 'tip', 1, '100.00').tipAmount).toBeCloseTo(8, DIGITS);
    expect(calculateTip('40.00', 20, 'none', 'tip', 1, '100.00', 'afterTax').tipAmount).toBeCloseTo(28, DIGITS);
  });

  it.each(['', '0', 'abc', '-5'])('after tax, treats tax %p as 0', (tax) => {
    expect(calculateTip('42.75', 20, 'up', 'person', 3, tax, 'afterTax')).toEqual(
      calculateTip('42.75', 20, 'up', 'person', 3),
    );
  });
});

describe('calculateTip — invariants', () => {
  const modes: RoundingMode[] = ['none', 'up', 'down', 'standard'];
  const targets: RoundingTarget[] = ['tip', 'total', 'person'];

  it.each(targets.flatMap((t) => modes.map((m) => [t, m] as const)))(
    'holds for every bill, tip and headcount (%s/%s)',
    (target, mode) => {
      for (const bill of ['0.01', '0.99', '5.90', '19.99', '123.45']) {
        for (const pct of [0, 1, 15, 18, 22, 50]) {
          for (const people of [1, 2, 3, 7, 20]) {
            const r = calculateTip(bill, pct, mode, target, people);
            // Tip is never negative, and total = bill + tip.
            expect(r.tipAmount).toBeGreaterThanOrEqual(0);
            expect(r.totalAmount).toBeCloseTo(parseFloat(bill) + r.tipAmount, DIGITS);
            // Each pays is a whole number of cents...
            expect(Math.round(r.perPersonAmount * 100)).toBeCloseTo(r.perPersonAmount * 100, 6);
            // ...covers the total, and overpays by less than one cent per person.
            const collected = r.perPersonAmount * people;
            expect(collected).toBeGreaterThanOrEqual(r.totalAmount - 1e-9);
            expect(collected - r.totalAmount).toBeLessThan(people * 0.01);
          }
        }
      }
    },
  );
});

describe('calculateTip — unusable headcount', () => {
  // The UI stepper keeps people in 1–20; this guards the model itself.
  it.each([0, -3, NaN, 0.5])('treats %p people as 1', (people) => {
    expect(calculateTip('40.00', 20, 'up', 'person', people)).toEqual(
      calculateTip('40.00', 20, 'up', 'person', 1),
    );
  });

  it('rounds a fractional headcount down', () => {
    expect(calculateTip('42.75', 20, 'up', 'person', 3.9)).toEqual(
      calculateTip('42.75', 20, 'up', 'person', 3),
    );
  });

  it('never returns -0 for a zero total', () => {
    expect(Object.is(calculateTip('', 20, 'up', 'person', 3).perPersonAmount, -0)).toBe(false);
  });
});

describe('calculateTip — unparseable bill input', () => {
  // BillInput strips these before they reach the model; this guards the
  // model itself if it's ever called from somewhere that doesn't.
  it.each(['', ' ', 'abc', '.', '<script>alert(1)</script>', "1'; DROP TABLE bills;--x"])(
    'falls back to parseFloat(%p) || 0 and never yields NaN',
    (bill) => {
      // The SQL-ish string starts with "1", which parseFloat reads as 1.
      const expected = parseFloat(bill) || 0;
      const r = calculateTip(bill, 20, 'up', 'person', 3);
      expect(r.totalAmount).toBeCloseTo(expected + r.tipAmount, DIGITS);
      expect(Number.isNaN(r.tipAmount)).toBe(false);
      expect(Number.isNaN(r.totalAmount)).toBe(false);
      expect(Number.isNaN(r.perPersonAmount)).toBe(false);
    },
  );

  it('reads a leading number and ignores trailing junk, like parseFloat', () => {
    expect(calculateTip('12abc', 25, 'none', 'tip')).toEqual({
      tipAmount: 3,
      totalAmount: 15,
      perPersonAmount: 15,
    });
  });
});
