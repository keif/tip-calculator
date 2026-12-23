export type RoundingMode = 'none' | 'up' | 'down' | 'standard';

export type RoundingTarget = 'tip' | 'total' | 'person';

/** What the tip percentage applies to: the bill alone, or the bill plus tax & fees. */
export type TipBase = 'beforeTax' | 'afterTax';

export interface TipCalculation {
  tipAmount: number;
  totalAmount: number;
  /** What each person pays: total / people, rounded up to the cent. */
  perPersonAmount: number;
}
