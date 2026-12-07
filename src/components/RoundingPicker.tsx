import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { RoundingMode, RoundingTarget } from '../types';
import { ROUNDING_OPTIONS, ROUNDING_TARGET_OPTIONS } from '../constants';
import { COLORS, FONTS } from '../constants/theme';

interface RoundingPickerProps {
  mode: RoundingMode;
  onModeChange: (value: RoundingMode) => void;
  target: RoundingTarget;
  onTargetChange: (value: RoundingTarget) => void;
}

interface ChipsProps<T extends string> {
  label: string;
  options: { label: string; value: T }[];
  selected: T;
  onSelect: (value: T) => void;
}

function Chips<T extends string>({ label, options, selected, onSelect }: ChipsProps<T>) {
  return (
    <View style={styles.chips} accessibilityRole="radiogroup" accessibilityLabel={label}>
      {options.map((option) => {
        const active = option.value === selected;
        return (
          <TouchableOpacity
            key={option.value}
            style={[styles.chip, active && styles.chipActive]}
            onPress={() => onSelect(option.value)}
            accessibilityRole="radio"
            accessibilityState={{ checked: active }}
          >
            <Text
              style={[styles.chipText, active && styles.chipTextActive]}
              numberOfLines={1}
              adjustsFontSizeToFit
              maxFontSizeMultiplier={1.2}
            >
              {option.label}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

export function RoundingPicker({ mode, onModeChange, target, onTargetChange }: RoundingPickerProps) {
  return (
    <View style={styles.container}>
      <Text style={styles.label} maxFontSizeMultiplier={1.5}>
        Round
      </Text>
      <Chips label="Round what" options={ROUNDING_TARGET_OPTIONS} selected={target} onSelect={onTargetChange} />
      <Chips label="Round how" options={ROUNDING_OPTIONS} selected={mode} onSelect={onModeChange} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 8,
  },
  label: {
    fontFamily: FONTS.medium,
    fontSize: 20,
    color: COLORS.muted,
  },
  chips: {
    flexDirection: 'row',
    gap: 8,
  },
  chip: {
    flex: 1,
    minHeight: 44,
    borderRadius: 22,
    paddingHorizontal: 6,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.surface,
  },
  chipActive: {
    backgroundColor: COLORS.gold,
  },
  chipText: {
    fontFamily: FONTS.medium,
    fontSize: 19,
    color: COLORS.text,
  },
  chipTextActive: {
    fontFamily: FONTS.semibold,
    color: COLORS.ink,
  },
});
