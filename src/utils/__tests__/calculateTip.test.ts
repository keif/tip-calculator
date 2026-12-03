import { describe, expect, it } from '@jest/globals';
import { RoundingMode, RoundingTarget } from '../../types';
import { calculateTip } from '../calculateTip';

// Mirrors the table in TESTCASES.md row for row. Add or change a row there
// first; TipCalculator.swift must satisfy the same table.
const CASES: [number, string, number, RoundingTarget, RoundingMode, number, number][] = [
  // #   bill      tip%  target   mode        tip    total
  [1, '40.00', 20, 'tip', 'none', 8.0, 48.0],
  [2, '40.00', 18, 'tip', 'none', 7.2, 47.2],
  [3, '40.00', 18, 'tip', 'up', 8.0, 48.0],
  [4, '40.00', 18, 'tip', 'down', 7.0, 47.0],
  [5, '40.00', 18, 'tip', 'standard', 7.0, 47.0],
  [6, '40.00', 19, 'tip', 'standard', 8.0, 48.0],
  [7, '42.75', 20, 'total', 'none', 8.55, 51.3],
  [8, '42.75', 20, 'total', 'up', 9.25, 52.0],
  [9, '42.75', 20, 'total', 'down', 8.25, 51.0],
  [10, '42.75', 20, 'total', 'standard', 8.25, 51.0],
  [11, '50.40', 0, 'total', 'up', 0.0, 50.4],
  [12, '5.90', 1, 'total', 'down', 0.0, 5.9],
  [13, '100.00', 0, 'tip', 'up', 0.0, 100.0],
  [14, '', 20, 'tip', 'none', 0.0, 0.0],
];

// Floating point: 40 * 0.18 is 7.200000000000001, so compare to 9 decimals.
const DIGITS = 9;

describe('calculateTip — TESTCASES.md contract', () => {
  it.each(CASES)(
    'row %i: bill %p @ %i%% round %s/%s → tip %d, total %d',
    (_row, bill, pct, target, mode, expectedTip, expectedTotal) => {
      const { tipAmount, totalAmount } = calculateTip(bill, pct, mode, target);
      expect(tipAmount).toBeCloseTo(expectedTip, DIGITS);
      expect(totalAmount).toBeCloseTo(expectedTotal, DIGITS);
    },
  );
});

describe('calculateTip — invariants', () => {
  const modes: RoundingMode[] = ['none', 'up', 'down', 'standard'];
  const targets: RoundingTarget[] = ['tip', 'total'];

  it.each(targets.flatMap((t) => modes.map((m) => [t, m] as const)))(
    'tip is never negative and total = bill + tip (%s/%s)',
    (target, mode) => {
      for (const bill of ['0.01', '0.99', '5.90', '19.99', '123.45']) {
        for (const pct of [0, 1, 15, 18, 22, 50]) {
          const { tipAmount, totalAmount } = calculateTip(bill, pct, mode, target);
          expect(tipAmount).toBeGreaterThanOrEqual(0);
          expect(totalAmount).toBeCloseTo(parseFloat(bill) + tipAmount, DIGITS);
        }
      }
    },
  );
});

describe('calculateTip — unparseable bill input', () => {
  // BillInput strips these before they reach the model; this guards the
  // model itself if it's ever called from somewhere that doesn't.
  it.each(['', ' ', 'abc', '.', '<script>alert(1)</script>', "1'; DROP TABLE bills;--x"])(
    'falls back to parseFloat(%p) || 0 and never yields NaN',
    (bill) => {
      // The SQL-ish string starts with "1", which parseFloat reads as 1.
      const expected = parseFloat(bill) || 0;
      const { tipAmount, totalAmount } = calculateTip(bill, 20, 'up', 'tip');
      expect(totalAmount).toBeCloseTo(expected + tipAmount, DIGITS);
      expect(Number.isNaN(tipAmount)).toBe(false);
      expect(Number.isNaN(totalAmount)).toBe(false);
    },
  );

  it('reads a leading number and ignores trailing junk, like parseFloat', () => {
    expect(calculateTip('12abc', 25, 'none', 'tip')).toEqual({ tipAmount: 3, totalAmount: 15 });
  });
});
