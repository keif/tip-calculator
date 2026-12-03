import { useState, useMemo } from 'react';
import { RoundingMode, RoundingTarget } from '../types';
import { calculateTip } from '../utils/calculateTip';
import { PEOPLE, TIP_SLIDER } from '../constants';

export function useTipCalculator() {
  const [billAmount, setBillAmount] = useState<string>('');
  const [tipPercentage, setTipPercentage] = useState<number>(TIP_SLIDER.DEFAULT);
  const [roundingMode, setRoundingMode] = useState<RoundingMode>('none');
  const [roundingTarget, setRoundingTarget] = useState<RoundingTarget>('tip');
  const [people, setPeople] = useState<number>(PEOPLE.DEFAULT);

  const calculation = useMemo(
    () => calculateTip(billAmount, tipPercentage, roundingMode, roundingTarget, people),
    [billAmount, tipPercentage, roundingMode, roundingTarget, people],
  );

  return {
    billAmount,
    setBillAmount,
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
