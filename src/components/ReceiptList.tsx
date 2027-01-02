import React, { useState } from 'react';
import { Alert, FlatList, Modal, StyleSheet, Switch, Text, TouchableOpacity, View } from 'react-native';
import { COLORS, FONTS } from '../constants/theme';
import {
  deleteAllReceipts,
  deleteReceipt,
  hasStoredReceipts,
  listReceipts,
  ReceiptChanges,
  receiptAmounts,
  SavedReceipt,
  updateReceipt,
} from '../utils/savedReceipts';
import { ReceiptDetail, receiptDate, receiptMoney } from './ReceiptDetail';

interface ReceiptListProps {
  saving: boolean;
  onSavingChange: (saving: boolean) => void;
  /** Called when a receipt's tip is corrected here, so the calculator stops changing it. */
  onAmountsEdited: (id: string) => void;
}

/** The "Receipts" link, and the sheet it opens. */
export function ReceiptList({ saving, onSavingChange, onAmountsEdited }: ReceiptListProps) {
  // Null while closed: the list is read from disk each time it opens.
  const [receipts, setReceipts] = useState<SavedReceipt[] | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selected = receipts?.find((receipt) => receipt.id === selectedId);
  // Damaged receipts aren't listed, but their photos must still be deletable.
  const stored = receipts !== null && (receipts.length > 0 || hasStoredReceipts());

  const attempt = (action: () => void, failure: string) => {
    try {
      action();
    } catch {
      Alert.alert(failure);
    }
  };

  const open = () => attempt(() => setReceipts(listReceipts()), "Couldn't open your receipts");

  const close = () => {
    setSelectedId(null);
    setReceipts(null);
  };

  const change = (id: string, changes: ReceiptChanges) =>
    attempt(() => {
      if (changes.tip !== undefined) onAmountsEdited(id);
      const updated = updateReceipt(id, changes);
      if (updated) setReceipts((all) => all && all.map((receipt) => (receipt.id === id ? updated : receipt)));
    }, "Couldn't save that change");

  const remove = (id: string) =>
    attempt(() => {
      deleteReceipt(id);
      setSelectedId(null);
      setReceipts((all) => all && all.filter((receipt) => receipt.id !== id));
    }, "Couldn't delete this receipt");

  const confirmDeleteAll = () =>
    Alert.alert('Delete all receipts?', "Every saved receipt and photo will be deleted. This can't be undone.", [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete all',
        style: 'destructive',
        onPress: () =>
          attempt(() => {
            deleteAllReceipts();
            setReceipts([]);
          }, "Couldn't delete your receipts"),
      },
    ]);

  const renderRow = ({ item }: { item: SavedReceipt }) => {
    const money = receiptMoney(item);
    const { total, counted } = receiptAmounts(item);
    return (
      <TouchableOpacity style={styles.row} onPress={() => setSelectedId(item.id)} accessibilityRole="button">
        <View style={styles.rowText}>
          <Text style={styles.place} numberOfLines={1}>
            {item.place || 'Receipt'}
          </Text>
          <Text style={styles.detail}>{receiptDate(item)}</Text>
        </View>
        <View style={styles.rowAmounts}>
          <Text style={styles.place}>{money.format(counted)}</Text>
          {counted !== total && <Text style={styles.detail}>of {money.format(total)}</Text>}
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <>
      <TouchableOpacity style={styles.link} onPress={open} hitSlop={8} accessibilityRole="button">
        <Text style={styles.linkText} maxFontSizeMultiplier={1.2}>
          Receipts
        </Text>
      </TouchableOpacity>

      <Modal
        visible={receipts !== null}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={close}
      >
        <View style={styles.sheet}>
          <View style={styles.header}>
            {selected ? (
              <TouchableOpacity
                style={styles.headerButton}
                onPress={() => setSelectedId(null)}
                accessibilityRole="button"
              >
                <Text style={styles.headerButtonText}>‹ Receipts</Text>
              </TouchableOpacity>
            ) : (
              <Text style={styles.title} accessibilityRole="header">
                Receipts
              </Text>
            )}
            <TouchableOpacity style={styles.headerButton} onPress={close} accessibilityRole="button">
              <Text style={styles.headerButtonText}>Done</Text>
            </TouchableOpacity>
          </View>

          {selected ? (
            <ReceiptDetail
              key={selected.id}
              receipt={selected}
              onChange={(changes) => change(selected.id, changes)}
              onDelete={() => remove(selected.id)}
            />
          ) : (
            <FlatList
              data={receipts ?? []}
              keyExtractor={(receipt) => receipt.id}
              renderItem={renderRow}
              contentContainerStyle={styles.list}
              ListHeaderComponent={
                <View style={styles.switchRow}>
                  <Text style={styles.switchLabel}>Keep receipts I scan</Text>
                  <Switch
                    value={saving}
                    onValueChange={onSavingChange}
                    trackColor={{ true: COLORS.ink }}
                    accessibilityLabel="Keep receipts I scan"
                    style={styles.switch}
                  />
                </View>
              }
              ListEmptyComponent={
                <Text style={styles.empty}>
                  {stored
                    ? "Some saved receipts can't be read."
                    : saving
                      ? 'Receipts you scan will show up here.'
                      : 'Nothing saved.'}
                </Text>
              }
              ListFooterComponent={
                stored ? (
                  <TouchableOpacity style={styles.deleteAll} onPress={confirmDeleteAll} accessibilityRole="button">
                    <Text style={styles.headerButtonText}>Delete all</Text>
                  </TouchableOpacity>
                ) : undefined
              }
            />
          )}
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  link: {
    minHeight: 28,
    justifyContent: 'center',
    borderBottomWidth: 2,
    borderBottomColor: COLORS.ink,
  },
  linkText: {
    fontFamily: FONTS.semibold,
    fontSize: 20,
    color: COLORS.ink,
  },
  sheet: {
    flex: 1,
    backgroundColor: COLORS.mint,
  },
  header: {
    width: '100%',
    maxWidth: 480,
    alignSelf: 'center',
    minHeight: 64,
    paddingHorizontal: 22,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  title: {
    fontFamily: FONTS.bold,
    fontSize: 32,
    color: COLORS.ink,
  },
  headerButton: {
    minHeight: 44,
    justifyContent: 'center',
  },
  headerButtonText: {
    fontFamily: FONTS.semibold,
    fontSize: 21,
    color: COLORS.ink,
  },
  list: {
    width: '100%',
    maxWidth: 480,
    alignSelf: 'center',
    paddingHorizontal: 22,
    paddingBottom: 48,
  },
  switchRow: {
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 2,
    borderBottomColor: COLORS.ink,
  },
  switch: {
    alignSelf: 'center',
  },
  switchLabel: {
    flexShrink: 1,
    fontFamily: FONTS.medium,
    fontSize: 21,
    color: COLORS.ink,
  },
  row: {
    minHeight: 68,
    paddingVertical: 8,
    flexDirection: 'row',
    alignItems: 'center',
    columnGap: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.mintLine,
  },
  rowText: {
    flex: 1,
  },
  rowAmounts: {
    alignItems: 'flex-end',
  },
  place: {
    fontFamily: FONTS.semibold,
    fontSize: 24,
    color: COLORS.ink,
  },
  detail: {
    fontFamily: FONTS.medium,
    fontSize: 18,
    color: COLORS.muted,
  },
  empty: {
    marginTop: 24,
    fontFamily: FONTS.medium,
    fontSize: 21,
    color: COLORS.muted,
  },
  deleteAll: {
    minHeight: 44,
    marginTop: 24,
    alignSelf: 'flex-start',
    justifyContent: 'center',
  },
});
