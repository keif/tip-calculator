import { RoundingMode, RoundingTarget, TipCalculation } from '../types';
import { applyRounding } from './rounding';

/**
 * Pure tip model shared by the phone app. Must stay in sync with
 * TipCalculator.swift; TESTCASES.md is the contract both implement.
 */
export function calculateTip(
  billAmount: string,
  tipPercentage: number,
  roundingMode: RoundingMode,
  roundingTarget: RoundingTarget,
): TipCalculation {
  const bill = parseFloat(billAmount) || 0;
  const rawTip = bill * (tipPercentage / 100);

  // Don't apply rounding if tip percentage is 0 (can't have negative tip)
  const effectiveRoundingMode = tipPercentage === 0 ? 'none' : roundingMode;

  if (roundingTarget === 'tip') {
    const tipAmount = applyRounding(rawTip, effectiveRoundingMode);
    return { tipAmount, totalAmount: bill + tipAmount };
  }

  // Round the total, never below the bill (tip can't be negative)
  const totalAmount = Math.max(bill, applyRounding(bill + rawTip, effectiveRoundingMode));
  return { tipAmount: totalAmount - bill, totalAmount };
}
