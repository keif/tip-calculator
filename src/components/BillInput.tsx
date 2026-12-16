import React, { ReactNode, RefObject } from 'react';
import {
  View,
  TextInput,
  type TextInputInstance,
  Text,
  StyleSheet,
  TouchableOpacity,
} from 'react-native';
import { COLORS, FONTS } from '../constants/theme';

interface BillInputProps {
  value: string;
  onChangeText: (text: string) => void;
  label?: string;
  inputRef?: RefObject<TextInputInstance | null>;
  /** Secondary amounts are set smaller. */
  small?: boolean;
  /** Sits under the label, e.g. the scan button. */
  accessory?: ReactNode;
}

export function BillInput({
  value,
  onChangeText,
  label = 'Bill',
  inputRef,
  small = false,
  accessory,
}: BillInputProps) {
  const handleChange = (text: string) => {
    // Allow only numbers and one decimal point
    const cleaned = text.replace(/[^0-9.]/g, '');
    // Prevent multiple decimal points
    const parts = cleaned.split('.');
    if (parts.length > 2) {
      return;
    }
    // Limit to 2 decimal places
    if (parts[1]?.length > 2) {
      return;
    }
    onChangeText(cleaned);
  };

  // TextInput can't shrink to fit, so step long amounts down to stay readable.
  const sizeStyle = small
    ? styles.amountSmall
    : value.length > 8
      ? styles.amountLong
      : value.length > 6 && styles.amountMedium;

  const handleClear = () => {
    onChangeText('');
  };

  return (
    <View style={styles.container}>
      <View>
        <Text style={styles.label} maxFontSizeMultiplier={1.3}>
          {label}
        </Text>
        {accessory}
      </View>
      <View style={styles.field}>
        <Text style={[styles.amount, sizeStyle]} maxFontSizeMultiplier={1.2}>
          $
        </Text>
        <View style={styles.inputBox}>
          {/* Hidden copy that sizes the box: TextInput's own width lags behind
              font size changes and clips the first digit. */}
          <Text
            style={[styles.amount, styles.sizer, sizeStyle]}
            numberOfLines={1}
            maxFontSizeMultiplier={1.2}
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
          >
            {value || '0.00'}
          </Text>
          <TextInput
            ref={inputRef}
            accessibilityLabel={label}
            style={[styles.amount, styles.input, sizeStyle]}
            value={value}
            onChangeText={handleChange}
            keyboardType="decimal-pad"
            // The keypad covers the coin and has no key to close it; on iOS this
            // adds a Done button above it.
            returnKeyType="done"
            placeholder="0.00"
            placeholderTextColor={COLORS.muted}
            selectionColor={COLORS.ink}
            maxFontSizeMultiplier={1.2}
          />
        </View>
        {value.length > 0 && (
          <TouchableOpacity
            onPress={handleClear}
            style={styles.clearButton}
            accessibilityRole="button"
            accessibilityLabel={`Clear ${label}`}
          >
            <View style={styles.clearCircle}>
              <Text style={styles.clearText} allowFontScaling={false}>
                ✕
              </Text>
            </View>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    // On narrow screens the amount drops to its own line instead of clipping.
    flexWrap: 'wrap',
    alignItems: 'center',
    columnGap: 12,
  },
  label: {
    fontFamily: FONTS.medium,
    fontSize: 20,
    color: COLORS.muted,
  },
  field: {
    // No flexShrink: a lone grow-and-shrink child measures as 0 and never wraps.
    flexGrow: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  amount: {
    fontFamily: FONTS.semibold,
    fontSize: 44,
    color: COLORS.ink,
  },
  amountMedium: {
    fontSize: 32,
  },
  amountLong: {
    fontSize: 24,
  },
  amountSmall: {
    fontSize: 26,
  },
  inputBox: {
    flexShrink: 1,
    minWidth: 44,
    minHeight: 44,
    justifyContent: 'center',
    borderBottomWidth: 2,
    borderBottomColor: COLORS.ink,
  },
  sizer: {
    opacity: 0,
    // Room for the cursor.
    paddingRight: 4,
  },
  input: {
    ...StyleSheet.absoluteFill,
    padding: 0,
    textAlign: 'right',
  },
  clearButton: {
    width: 44,
    height: 44,
    // Lines the circle up with the right edge; the tap area runs past it.
    marginRight: -10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  clearCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.ink,
  },
  clearText: {
    fontSize: 13,
    lineHeight: 16,
    fontWeight: '700',
    color: COLORS.white,
  },
});
