export const TIP_PERCENT = {
  MIN: 0,
  MAX: 30,
  DEFAULT: 20,
  STEP: 1,
} as const;

export const ROUNDING_OPTIONS: { label: string; value: import('../types').RoundingMode }[] = [
  { label: 'none', value: 'none' },
  { label: 'up', value: 'up' },
  { label: 'down', value: 'down' },
  { label: 'nearest', value: 'standard' },
];

export const ROUNDING_TARGET_OPTIONS: { label: string; value: import('../types').RoundingTarget }[] = [
  { label: 'just the tip', value: 'tip' },
  { label: 'the total', value: 'total' },
  { label: 'each share', value: 'person' },
];

export const TIP_BASE_OPTIONS: { label: string; value: import('../types').TipBase }[] = [
  { label: 'before tax', value: 'beforeTax' },
  { label: 'after tax', value: 'afterTax' },
];

export const PEOPLE = {
  MIN: 1,
  MAX: 20,
  DEFAULT: 1,
} as const;
