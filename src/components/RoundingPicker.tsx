import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { RoundingMode, RoundingTarget, TipBase } from '../types';
import { ROUNDING_OPTIONS, ROUNDING_TARGET_OPTIONS, TIP_BASE_OPTIONS } from '../constants';
import { COLORS, FONTS } from '../constants/theme';

interface RoundingPickerProps {
  mode: RoundingMode;
  onModeChange: (value: RoundingMode) => void;
  target: RoundingTarget;
  onTargetChange: (value: RoundingTarget) => void;
}

interface ChoicesProps<T extends string> {
  label: string;
  options: { label: string; value: T }[];
  selected: T;
  onSelect: (value: T) => void;
}

function Choices<T extends string>({ label, options, selected, onSelect }: ChoicesProps<T>) {
  return (
    <View style={styles.choices} accessibilityRole="radiogroup" accessibilityLabel={label}>
      {options.map((option) => {
        const active = option.value === selected;
        return (
          <TouchableOpacity
            key={option.value}
            style={styles.choice}
            onPress={() => onSelect(option.value)}
            accessibilityRole="radio"
            accessibilityState={{ checked: active }}
          >
            <View style={[styles.underline, active && styles.underlineActive]}>
              <Text
                style={[styles.choiceText, active && styles.choiceTextActive]}
                numberOfLines={1}
                maxFontSizeMultiplier={1.2}
              >
                {option.label}
              </Text>
            </View>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

/** Reads as a sentence across the two rows: "Round up / just the tip". */
export function RoundingPicker({ mode, onModeChange, target, onTargetChange }: RoundingPickerProps) {
  return (
    <View style={styles.container}>
      <Text style={styles.label} maxFontSizeMultiplier={1.2}>
        Round
      </Text>
      <View style={styles.rows}>
        <Choices label="Round how" options={ROUNDING_OPTIONS} selected={mode} onSelect={onModeChange} />
        <Choices label="Round what" options={ROUNDING_TARGET_OPTIONS} selected={target} onSelect={onTargetChange} />
      </View>
    </View>
  );
}

/** "Tip on before tax / after tax". Only worth showing when there's tax. */
export function TipBasePicker({ value, onChange }: { value: TipBase; onChange: (value: TipBase) => void }) {
  return (
    <View style={styles.container}>
      <Text style={styles.label} maxFontSizeMultiplier={1.2}>
        Tip on
      </Text>
      <View style={styles.rows}>
        <Choices label="Tip on" options={TIP_BASE_OPTIONS} selected={value} onSelect={onChange} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    columnGap: 16,
  },
  label: {
    marginTop: 8,
    fontFamily: FONTS.medium,
    fontSize: 21,
    color: COLORS.muted,
  },
  rows: {
    flex: 1,
  },
  choices: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  choice: {
    minWidth: 44,
    minHeight: 44,
    justifyContent: 'center',
  },
  choiceText: {
    fontFamily: FONTS.medium,
    fontSize: 21,
    color: COLORS.muted,
  },
  choiceTextActive: {
    fontFamily: FONTS.bold,
    color: COLORS.ink,
  },
  underline: {
    alignSelf: 'flex-start',
    borderBottomWidth: 3,
    borderBottomColor: 'transparent',
  },
  underlineActive: {
    borderBottomColor: COLORS.ink,
  },
});
