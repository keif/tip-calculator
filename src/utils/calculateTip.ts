import { RoundingMode, RoundingTarget, TipBase, TipCalculation } from '../types';
import { applyRounding } from './rounding';

/**
 * Rounds up to the next cent. The epsilon absorbs float noise such as
 * 2.95 * 100 === 295.00000000000006, which a bare ceil would turn into 2.96.
 * Clamped at 0 so a zero total doesn't come back as -0.
 */
export function ceilToCent(value: number): number {
  return Math.max(0, Math.ceil(value * 100 - 1e-6) / 100);
}

/**
 * Pure tip model shared by the phone app. Must stay in sync with
 * TipCalculator.swift; TESTCASES.md is the contract both implement.
 */
export function calculateTip(
  billAmount: string,
  tipPercentage: number,
  roundingMode: RoundingMode,
  roundingTarget: RoundingTarget,
  people: number = 1,
  taxAmount: string = '',
  tipBase: TipBase = 'beforeTax',
): TipCalculation {
  const bill = parseFloat(billAmount) || 0;
  // Tax & fees are owed, and tipped on only after tax (TESTCASES.md rows 26–37).
  const tax = Math.max(0, parseFloat(taxAmount) || 0);
  const rawTip = (tipBase === 'afterTax' ? bill + tax : bill) * (tipPercentage / 100);
  // What's owed before the tip; every clamp below keeps the total at or above it.
  const base = bill + tax;
  // Fewer than 1 person (or NaN) would divide by zero; treat it as 1.
  const headcount = Math.max(1, Math.floor(people) || 1);

  // Don't apply rounding if tip percentage is 0 (can't have negative tip)
  const effectiveRoundingMode = tipPercentage === 0 ? 'none' : roundingMode;

  let tipAmount: number;
  let totalAmount: number;

  if (roundingTarget === 'tip') {
    tipAmount = applyRounding(rawTip, effectiveRoundingMode);
    totalAmount = base + tipAmount;
  } else if (roundingTarget === 'total') {
    // Round the total, never below what's owed (tip can't be negative)
    totalAmount = Math.max(base, applyRounding(base + rawTip, effectiveRoundingMode));
    tipAmount = totalAmount - base;
  } else {
    // Round each person's share, never below their share of what's owed
    const rawShare = (base + rawTip) / headcount;
    const share = Math.max(base / headcount, applyRounding(rawShare, effectiveRoundingMode));
    // (base / n) * n can land a hair under base in floating point, which
    // would show as a "-0.00" tip; clamp the total too.
    totalAmount = Math.max(base, share * headcount);
    tipAmount = totalAmount - base;
  }

  return {
    tipAmount,
    totalAmount,
    perPersonAmount: ceilToCent(totalAmount / headcount),
  };
}
