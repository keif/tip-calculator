import React, { useState } from 'react';
import {
  ActionSheetIOS,
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Linking,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import ReceiptOcr from '../../modules/receipt-ocr';
import { COLORS, FONTS } from '../constants/theme';
import { groupRows, parseReceipt, ReceiptReading } from '../utils/parseReceipt';
import { BillInput } from './BillInput';

interface ReceiptScannerProps {
  /** Called only after the user has checked the amounts. */
  onConfirm: (bill: string, tax: string) => void;
  /** Called when nothing usable was read, so the bill field can take focus. */
  onNothingFound: () => void;
}

type Source = 'camera' | 'library';

const PICKER_OPTIONS: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 1 };

export function ReceiptScanner({ onConfirm, onNothingFound }: ReceiptScannerProps) {
  const [busy, setBusy] = useState(false);
  const [reading, setReading] = useState<ReceiptReading | null>(null);
  const [bill, setBill] = useState('');
  const [tax, setTax] = useState('');

  // Scanning needs the native Vision module, which only the iOS build has.
  if (!ReceiptOcr) return null;
  const ocr = ReceiptOcr;

  const nothingFound = (title: string) =>
    Alert.alert(title, 'Enter the amount yourself, or try again with the whole receipt flat and in focus.', [
      { text: 'OK', onPress: onNothingFound },
    ]);

  const scan = async (source: Source) => {
    // One error boundary for permission, picker and OCR: any failure falls
    // back to typing the amount.
    try {
      if (source === 'camera') {
        const { granted } = await ImagePicker.requestCameraPermissionsAsync();
        if (!granted) {
          Alert.alert(
            'Camera access is off',
            'Allow camera access in Settings to scan receipts, or choose a photo instead.',
            [
              { text: 'Cancel', style: 'cancel' },
              { text: 'Open Settings', onPress: () => Linking.openSettings() },
            ],
          );
          return;
        }
      }
      const result =
        source === 'camera'
          ? await ImagePicker.launchCameraAsync(PICKER_OPTIONS)
          : await ImagePicker.launchImageLibraryAsync(PICKER_OPTIONS);
      if (result.canceled) return;

      setBusy(true);
      const parsed = parseReceipt(groupRows(await ocr.recognizeText(result.assets[0].uri)));
      if (parsed.bill === null && parsed.candidates.length === 0) {
        nothingFound("Couldn't find a total");
        return;
      }
      setBill(parsed.bill?.toFixed(2) ?? '');
      setTax(parsed.tax?.toFixed(2) ?? '');
      setReading(parsed);
    } catch {
      nothingFound("Couldn't read that photo");
    } finally {
      setBusy(false);
    }
  };

  const chooseSource = () =>
    ActionSheetIOS.showActionSheetWithOptions(
      { options: ['Take Photo', 'Choose from Library', 'Cancel'], cancelButtonIndex: 2 },
      (index) => {
        if (index === 0) scan('camera');
        else if (index === 1) scan('library');
      },
    );

  // "." passes BillInput's filter but isn't an amount.
  const hasBill = parseFloat(bill) > 0;

  const confirm = () => {
    onConfirm(bill, tax);
    setReading(null);
  };

  return (
    <>
      <TouchableOpacity
        style={styles.scanButton}
        onPress={chooseSource}
        disabled={busy}
        hitSlop={4}
        accessibilityRole="button"
      >
        {busy ? (
          <ActivityIndicator color={COLORS.gold} />
        ) : (
          <Text style={styles.scanText} maxFontSizeMultiplier={1.2}>
            Scan receipt
          </Text>
        )}
      </TouchableOpacity>

      <Modal
        visible={reading !== null}
        transparent
        animationType="slide"
        onRequestClose={() => setReading(null)}
      >
        <KeyboardAvoidingView behavior="padding" style={styles.backdrop}>
          {/* Scrolls so both fields stay reachable above the keyboard on small phones. */}
          <ScrollView
            style={styles.sheet}
            contentContainerStyle={styles.sheetContent}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="interactive"
          >
            <Text style={styles.title}>Check the amounts</Text>

            {reading?.bill === null && (
              <Text style={styles.note}>
                Couldn't tell which amount is the bill. Tap one below or type it.
              </Text>
            )}
            {reading?.total != null && (
              <Text style={styles.note}>Receipt total: ${reading.total.toFixed(2)}</Text>
            )}
            {reading?.gratuity != null && (
              <Text style={[styles.note, styles.warning]}>
                This receipt already includes a ${reading.gratuity.toFixed(2)} tip or service
                charge. You may want to set the tip to 0%.
              </Text>
            )}

            <BillInput label="Bill (tipped on)" value={bill} onChangeText={setBill} />
            <BillInput label="Tax & fees (not tipped)" value={tax} onChangeText={setTax} small />

            {reading && reading.candidates.length > 0 && (
              <>
                <Text style={styles.chipsLabel}>Or tap an amount to use it as the bill</Text>
                <View style={styles.chips}>
                  {reading.candidates.map((amount) => (
                    <TouchableOpacity
                      key={amount}
                      style={styles.chip}
                      onPress={() => setBill(amount.toFixed(2))}
                      accessibilityRole="button"
                    >
                      <Text style={styles.chipText}>${amount.toFixed(2)}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </>
            )}

            <View style={styles.actions}>
              <TouchableOpacity
                style={styles.secondary}
                onPress={() => setReading(null)}
                accessibilityRole="button"
              >
                <Text style={styles.secondaryText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.primary, !hasBill && styles.disabled]}
                onPress={confirm}
                disabled={!hasBill}
                accessibilityRole="button"
                accessibilityState={{ disabled: !hasBill }}
              >
                <Text style={styles.primaryText}>Use amounts</Text>
              </TouchableOpacity>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  scanButton: {
    minWidth: 112,
    minHeight: 36,
    marginTop: 6,
    paddingHorizontal: 14,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.surface,
  },
  scanText: {
    fontFamily: FONTS.semibold,
    fontSize: 18,
    color: COLORS.gold,
  },
  backdrop: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0,0,0,0.6)',
  },
  sheet: {
    flexGrow: 0,
    maxHeight: '90%',
    backgroundColor: COLORS.surface,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
  },
  sheetContent: {
    padding: 24,
    paddingBottom: 40,
    gap: 12,
  },
  title: {
    fontFamily: FONTS.bold,
    fontSize: 28,
    color: COLORS.text,
  },
  note: {
    fontFamily: FONTS.medium,
    fontSize: 18,
    color: COLORS.muted,
  },
  warning: {
    color: COLORS.gold,
  },
  chipsLabel: {
    marginTop: 8,
    fontFamily: FONTS.medium,
    fontSize: 18,
    color: COLORS.muted,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    minHeight: 44,
    justifyContent: 'center',
    borderRadius: 22,
    paddingHorizontal: 14,
    backgroundColor: COLORS.background,
  },
  chipText: {
    fontFamily: FONTS.medium,
    fontSize: 19,
    color: COLORS.text,
  },
  actions: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 12,
  },
  secondary: {
    flex: 1,
    height: 50,
    borderRadius: 25,
    borderWidth: 2,
    borderColor: COLORS.outline,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryText: {
    fontFamily: FONTS.semibold,
    fontSize: 20,
    color: COLORS.text,
  },
  primary: {
    flex: 1,
    height: 50,
    borderRadius: 25,
    backgroundColor: COLORS.gold,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryText: {
    fontFamily: FONTS.semibold,
    fontSize: 20,
    color: COLORS.ink,
  },
  disabled: {
    opacity: 0.4,
  },
});
