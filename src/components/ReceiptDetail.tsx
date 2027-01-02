import React, { useState } from 'react';
import { Alert, Image, ScrollView, Share, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { COLORS, FONTS } from '../constants/theme';
import { cleanAmountInput, deviceMoneyLocale, moneyFormat } from '../utils/money';
import { ReceiptChanges, receiptAmounts, receiptPhoto, SavedReceipt } from '../utils/savedReceipts';

/** Formats in the currency the receipt was scanned in, which may not be today's. */
export const receiptMoney = ({ currency }: SavedReceipt) =>
  moneyFormat({ tag: deviceMoneyLocale().tag, currency });

export const receiptDate = ({ scannedAt }: SavedReceipt) =>
  new Intl.DateTimeFormat(deviceMoneyLocale().tag, { dateStyle: 'medium' }).format(new Date(scannedAt));

interface ReceiptDetailProps {
  receipt: SavedReceipt;
  onChange: (changes: ReceiptChanges) => void;
  onDelete: () => void;
}

export function ReceiptDetail({ receipt, onChange, onDelete }: ReceiptDetailProps) {
  const [photo] = useState(() => receiptPhoto(receipt.id));
  const [photoShape, setPhotoShape] = useState(3 / 4);
  const money = receiptMoney(receipt);
  // Goes through the formatter so it shows the same cent as the calculator.
  const [tipText, setTipText] = useState(
    () => cleanAmountInput(money.format(receipt.tip)) ?? receipt.tip.toFixed(2),
  );
  const { total, share, counted } = receiptAmounts(receipt);

  const changeTip = (text: string) => {
    const cleaned = cleanAmountInput(text);
    if (cleaned === null) return;
    setTipText(cleaned);
    onChange({ tip: parseFloat(cleaned) || 0 });
  };

  const shareReceipt = async () => {
    const lines = [
      [receipt.place, receiptDate(receipt)].filter(Boolean).join(', '),
      `Bill ${money.format(receipt.bill)}, tax & fees ${money.format(receipt.tax)}, tip ${money.format(receipt.tip)}`,
      `Total ${money.format(total)}`,
      receipt.people > 1 && `My share ${money.format(share)} (split ${receipt.people} ways)`,
      receipt.note,
    ];
    try {
      await Share.share({ message: lines.filter(Boolean).join('\n'), ...(photo && { url: photo }) });
    } catch {
      Alert.alert("Couldn't share this receipt");
    }
  };

  const confirmDelete = () =>
    Alert.alert('Delete this receipt?', "This can't be undone.", [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: onDelete },
    ]);

  const amountRow = (label: string, amount: number) => (
    <View style={styles.row}>
      <Text style={styles.label}>{label}</Text>
      <Text style={styles.amount}>{money.format(amount)}</Text>
    </View>
  );

  const countsChoice = (value: SavedReceipt['counts'], label: string) => {
    const active = receipt.counts === value;
    return (
      <TouchableOpacity
        style={styles.choice}
        onPress={() => onChange({ counts: value })}
        accessibilityRole="radio"
        accessibilityState={{ checked: active }}
      >
        <Text style={[styles.choiceText, active && styles.choiceActive]}>{label}</Text>
      </TouchableOpacity>
    );
  };

  return (
    <ScrollView
      contentContainerStyle={styles.content}
      automaticallyAdjustKeyboardInsets
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="interactive"
    >
      <Text style={styles.date}>{receiptDate(receipt)}</Text>
      <TextInput
        style={styles.field}
        accessibilityLabel="Place"
        placeholder="Place"
        placeholderTextColor={COLORS.muted}
        selectionColor={COLORS.ink}
        defaultValue={receipt.place}
        onChangeText={(place) => onChange({ place })}
        maxLength={60}
        returnKeyType="done"
      />
      <TextInput
        style={styles.field}
        accessibilityLabel="Note"
        placeholder="Note"
        placeholderTextColor={COLORS.muted}
        selectionColor={COLORS.ink}
        defaultValue={receipt.note}
        onChangeText={(note) => onChange({ note })}
        maxLength={500}
        multiline
      />

      <View>
        {amountRow('Bill', receipt.bill)}
        {amountRow('Tax & fees', receipt.tax)}
        <View style={styles.row}>
          <Text style={styles.label}>Tip</Text>
          <View style={styles.tip}>
            {money.symbolFirst && <Text style={styles.amount}>{money.symbol}</Text>}
            <TextInput
              style={[styles.amount, styles.tipInput]}
              accessibilityLabel="Tip"
              value={tipText.replace('.', money.decimal)}
              onChangeText={changeTip}
              keyboardType="decimal-pad"
              returnKeyType="done"
              selectionColor={COLORS.ink}
              selectTextOnFocus
            />
            {!money.symbolFirst && <Text style={styles.amount}> {money.symbol}</Text>}
          </View>
        </View>
        {amountRow('Total', total)}
        {receipt.people > 1 && (
          <>
            {amountRow(`Each, split ${receipt.people} ways`, share)}
            <View style={styles.row} accessibilityRole="radiogroup" accessibilityLabel="Counts as">
              <Text style={styles.label}>Counts as</Text>
              <View style={styles.choices}>
                {countsChoice('share', 'my share')}
                {countsChoice('total', 'full total')}
              </View>
            </View>
            {amountRow('Expense', counted)}
          </>
        )}
      </View>

      <TouchableOpacity style={styles.primary} onPress={shareReceipt} accessibilityRole="button">
        <Text style={styles.primaryText}>Share receipt</Text>
      </TouchableOpacity>

      {photo ? (
        <Image
          source={{ uri: photo }}
          style={[styles.photo, { aspectRatio: photoShape }]}
          onLoad={({ nativeEvent: { source } }) => {
            if (source.width > 0 && source.height > 0) setPhotoShape(source.width / source.height);
          }}
          accessibilityLabel="Photo of the receipt"
        />
      ) : (
        <Text style={styles.label}>The photo is missing.</Text>
      )}

      <TouchableOpacity style={styles.delete} onPress={confirmDelete} accessibilityRole="button">
        <Text style={styles.deleteText}>Delete receipt</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: {
    width: '100%',
    maxWidth: 480,
    alignSelf: 'center',
    paddingHorizontal: 22,
    paddingBottom: 48,
    gap: 16,
  },
  date: {
    fontFamily: FONTS.medium,
    fontSize: 20,
    color: COLORS.muted,
  },
  field: {
    minHeight: 48,
    paddingVertical: 8,
    borderBottomWidth: 2,
    borderBottomColor: COLORS.ink,
    fontFamily: FONTS.semibold,
    fontSize: 24,
    color: COLORS.ink,
  },
  row: {
    minHeight: 44,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    columnGap: 12,
  },
  label: {
    fontFamily: FONTS.medium,
    fontSize: 21,
    color: COLORS.muted,
  },
  amount: {
    fontFamily: FONTS.semibold,
    fontSize: 24,
    color: COLORS.ink,
  },
  tip: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  tipInput: {
    minHeight: 44,
    paddingVertical: 0,
    textAlign: 'right',
    textDecorationLine: 'underline',
  },
  choices: {
    flexDirection: 'row',
    columnGap: 20,
  },
  choice: {
    minHeight: 44,
    justifyContent: 'center',
  },
  choiceText: {
    fontFamily: FONTS.medium,
    fontSize: 21,
    color: COLORS.muted,
  },
  choiceActive: {
    fontFamily: FONTS.bold,
    color: COLORS.ink,
    textDecorationLine: 'underline',
  },
  primary: {
    height: 50,
    backgroundColor: COLORS.ink,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryText: {
    fontFamily: FONTS.semibold,
    fontSize: 20,
    color: COLORS.coin,
  },
  photo: {
    width: '100%',
  },
  delete: {
    height: 50,
    borderWidth: 2,
    borderColor: COLORS.ink,
    alignItems: 'center',
    justifyContent: 'center',
  },
  deleteText: {
    fontFamily: FONTS.semibold,
    fontSize: 20,
    color: COLORS.ink,
  },
});
