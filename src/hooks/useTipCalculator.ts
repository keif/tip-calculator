import { useEffect, useMemo, useRef, useState } from 'react';
import { RoundingMode, RoundingTarget, TipBase } from '../types';
import { calculateTip } from '../utils/calculateTip';
import { loadRoundingPreference, saveRoundingPreference } from '../utils/roundingPreference';
import { PEOPLE, TIP_PERCENT } from '../constants';

export function useTipCalculator() {
  const [billAmount, setBillAmount] = useState<string>('');
  const [taxAmount, setTaxAmount] = useState<string>('');
  const [tipPercentage, setTipPercentage] = useState<number>(TIP_PERCENT.DEFAULT);
  const [roundingMode, setRoundingMode] = useState<RoundingMode>('none');
  const [roundingTarget, setRoundingTarget] = useState<RoundingTarget>('tip');
  const [tipBase, setTipBase] = useState<TipBase>('beforeTax');
  const [people, setPeople] = useState<number>(PEOPLE.DEFAULT);

  // Start with the rounding and tip-on choices made last time. A tap that lands before the saved
  // choice has loaded wins, and is what gets saved.
  const chosen = useRef(false);
  // Counts taps, so tapping the choice that's already selected still saves.
  const [choices, setChoices] = useState(0);
  useEffect(() => {
    loadRoundingPreference().then((saved) => {
      if (!saved || chosen.current) return;
      setRoundingMode(saved.mode);
      setRoundingTarget(saved.target);
      setTipBase(saved.tipBase);
    });
  }, []);
  useEffect(() => {
    if (chosen.current) saveRoundingPreference({ mode: roundingMode, target: roundingTarget, tipBase });
  }, [roundingMode, roundingTarget, tipBase, choices]);
  const chooseRounding = <T,>(set: (value: T) => void) => (value: T) => {
    chosen.current = true;
    set(value);
    setChoices((count) => count + 1);
  };

  const calculation = useMemo(
    () => calculateTip(billAmount, tipPercentage, roundingMode, roundingTarget, people, taxAmount, tipBase),
    [billAmount, tipPercentage, roundingMode, roundingTarget, people, taxAmount, tipBase],
  );

  return {
    billAmount,
    setBillAmount,
    taxAmount,
    setTaxAmount,
    tipPercentage,
    setTipPercentage,
    roundingMode,
    setRoundingMode: chooseRounding(setRoundingMode),
    roundingTarget,
    setRoundingTarget: chooseRounding(setRoundingTarget),
    tipBase,
    setTipBase: chooseRounding(setTipBase),
    people,
    setPeople,
    ...calculation,
  };
}
