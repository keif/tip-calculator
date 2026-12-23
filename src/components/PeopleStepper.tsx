import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { PEOPLE } from '../constants';
import { COLORS, FONTS } from '../constants/theme';
import { money } from '../utils/money';

interface PeopleStepperProps {
  value: number;
  onValueChange: (value: number) => void;
  perPersonAmount: number;
}

export function PeopleStepper({ value, onValueChange, perPersonAmount }: PeopleStepperProps) {
  const canDecrement = value > PEOPLE.MIN;
  const canIncrement = value < PEOPLE.MAX;

  return (
    <View style={styles.container}>
      <Text style={styles.share} numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1.3}>
        {value === 1 ? 'Just Jason' : `${money.format(perPersonAmount)} each`}
      </Text>
      <TouchableOpacity
        style={[styles.button, !canDecrement && styles.buttonDisabled]}
        onPress={() => onValueChange(value - 1)}
        disabled={!canDecrement}
        accessibilityRole="button"
        accessibilityLabel="Fewer people"
        accessibilityState={{ disabled: !canDecrement }}
      >
        <Text style={styles.buttonText} maxFontSizeMultiplier={1.2}>−</Text>
      </TouchableOpacity>
      <Text style={styles.value} maxFontSizeMultiplier={1.2} accessibilityLiveRegion="polite">
        {value}
      </Text>
      <TouchableOpacity
        style={[styles.button, !canIncrement && styles.buttonDisabled]}
        onPress={() => onValueChange(value + 1)}
        disabled={!canIncrement}
        accessibilityRole="button"
        accessibilityLabel="More people"
        accessibilityState={{ disabled: !canIncrement }}
      >
        <Text style={styles.buttonText} maxFontSizeMultiplier={1.2}>+</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  share: {
    flex: 1,
    marginRight: 12,
    fontFamily: FONTS.bold,
    fontSize: 30,
    color: COLORS.ink,
  },
  button: {
    width: 50,
    height: 50,
    borderRadius: 25,
    borderWidth: 2,
    borderColor: COLORS.ink,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonDisabled: {
    opacity: 0.4,
  },
  buttonText: {
    fontFamily: FONTS.semibold,
    fontSize: 28,
    lineHeight: 32,
    color: COLORS.ink,
  },
  value: {
    minWidth: 46,
    textAlign: 'center',
    fontFamily: FONTS.semibold,
    fontSize: 30,
    color: COLORS.ink,
  },
});
