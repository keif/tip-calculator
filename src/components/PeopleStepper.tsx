import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { PEOPLE } from '../constants';

interface PeopleStepperProps {
  value: number;
  onValueChange: (value: number) => void;
}

export function PeopleStepper({ value, onValueChange }: PeopleStepperProps) {
  const canDecrement = value > PEOPLE.MIN;
  const canIncrement = value < PEOPLE.MAX;

  return (
    <View style={styles.container}>
      <Text style={styles.label}>Split Between</Text>
      <View style={styles.stepper}>
        <TouchableOpacity
          style={[styles.button, !canDecrement && styles.buttonDisabled]}
          onPress={() => onValueChange(value - 1)}
          disabled={!canDecrement}
          accessibilityRole="button"
          accessibilityLabel="Fewer people"
          accessibilityState={{ disabled: !canDecrement }}
        >
          <Text style={styles.buttonText}>−</Text>
        </TouchableOpacity>
        <Text style={styles.value} accessibilityLiveRegion="polite">
          {value} {value === 1 ? 'person' : 'people'}
        </Text>
        <TouchableOpacity
          style={[styles.button, !canIncrement && styles.buttonDisabled]}
          onPress={() => onValueChange(value + 1)}
          disabled={!canIncrement}
          accessibilityRole="button"
          accessibilityLabel="More people"
          accessibilityState={{ disabled: !canIncrement }}
        >
          <Text style={styles.buttonText}>+</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: 24,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
  },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f5f5f5',
    borderRadius: 12,
    padding: 4,
  },
  button: {
    width: 36,
    height: 36,
    borderRadius: 8,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonDisabled: {
    opacity: 0.4,
  },
  buttonText: {
    fontSize: 20,
    fontWeight: '600',
    color: '#007AFF',
  },
  value: {
    minWidth: 88,
    textAlign: 'center',
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
  },
});
