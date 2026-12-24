import { useState, useMemo } from 'react';
import { RoundingMode, RoundingTarget } from '../types';
import { calculateTip } from '../utils/calculateTip';
import { PEOPLE, TIP_PERCENT } from '../constants';

export function useTipCalculator() {
  const [billAmount, setBillAmount] = useState<string>('');
  const [taxAmount, setTaxAmount] = useState<string>('');
  const [tipPercentage, setTipPercentage] = useState<number>(TIP_PERCENT.DEFAULT);
  const [roundingMode, setRoundingMode] = useState<RoundingMode>('none');
  const [roundingTarget, setRoundingTarget] = useState<RoundingTarget>('tip');
  const [people, setPeople] = useState<number>(PEOPLE.DEFAULT);

  const calculation = useMemo(
    () => calculateTip(billAmount, tipPercentage, roundingMode, roundingTarget, people, taxAmount),
    [billAmount, tipPercentage, roundingMode, roundingTarget, people, taxAmount],
  );

  return {
    billAmount,
    setBillAmount,
    taxAmount,
    setTaxAmount,
    tipPercentage,
    setTipPercentage,
    roundingMode,
    setRoundingMode,
    roundingTarget,
    setRoundingTarget,
    people,
    setPeople,
    ...calculation,
  };
}
