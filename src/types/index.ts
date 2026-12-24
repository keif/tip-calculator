export type RoundingMode = 'none' | 'up' | 'down' | 'standard';

export type RoundingTarget = 'tip' | 'total' | 'person';

export interface TipCalculation {
  tipAmount: number;
  totalAmount: number;
  /** What each person pays: total / people, rounded up to the cent. */
  perPersonAmount: number;
}
