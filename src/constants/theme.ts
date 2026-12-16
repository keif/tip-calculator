// Flat colour only: no gradients, shadows or tints.
export const COLORS = {
  mint: '#8FD3BC',
  /** Decorative lines on mint; too faint for anything that has to be read. */
  mintLine: '#5FAE95',
  coin: '#FFC72C',
  ink: '#1D2B24',
  /** Secondary text on mint or coin. */
  muted: '#2C5546',
  white: '#FFFFFF',
} as const;

// Custom fonts carry their own weight; don't combine these with fontWeight.
export const FONTS = {
  medium: 'BarlowCondensed_500Medium',
  semibold: 'BarlowCondensed_600SemiBold',
  bold: 'BarlowCondensed_700Bold',
} as const;
