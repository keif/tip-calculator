export const COLORS = {
  background: '#0E1116',
  surface: '#1D232D',
  outline: '#4B5565',
  text: '#FFFFFF',
  muted: '#AAB2BF',
  gold: '#FFD46B',
  goldDeep: '#F5A623',
  engraving: '#C97A00',
  /** Text on gold. */
  ink: '#3B2600',
} as const;

// Custom fonts carry their own weight; don't combine these with fontWeight.
export const FONTS = {
  medium: 'BarlowCondensed_500Medium',
  semibold: 'BarlowCondensed_600SemiBold',
  bold: 'BarlowCondensed_700Bold',
} as const;
