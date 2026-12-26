import React from 'react';
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { COLORS, FONTS } from '../constants/theme';
import { money } from '../utils/money';

interface TotalProps {
  totalAmount: number;
  tipAmount: number;
  tipPercentage: number;
}

export function Total({ totalAmount, tipAmount, tipPercentage }: TotalProps) {
  // Short phones get a smaller total so the split and rounding stay in view.
  const size = useWindowDimensions().height < 750 ? 72 : 112;

  return (
    <View>
      <Text style={styles.label} maxFontSizeMultiplier={1.3}>
        Total
      </Text>
      <Text
        style={[styles.total, { fontSize: size, lineHeight: size * 1.05 }]}
        numberOfLines={1}
        adjustsFontSizeToFit
        maxFontSizeMultiplier={1}
      >
        {money.format(totalAmount)}
      </Text>
      <Text style={styles.tip} maxFontSizeMultiplier={1.3}>
        {tipPercentage}% tip, {money.format(tipAmount)}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  label: {
    fontFamily: FONTS.semibold,
    fontSize: 22,
    color: COLORS.ink,
  },
  total: {
    fontFamily: FONTS.bold,
    color: COLORS.ink,
  },
  tip: {
    fontFamily: FONTS.semibold,
    fontSize: 28,
    color: COLORS.ink,
  },
});
