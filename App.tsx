import { useRef } from 'react';
import { StatusBar } from 'expo-status-bar';
import { useFonts } from 'expo-font';
import { BarlowCondensed_500Medium } from '@expo-google-fonts/barlow-condensed/500Medium';
import { BarlowCondensed_600SemiBold } from '@expo-google-fonts/barlow-condensed/600SemiBold';
import { BarlowCondensed_700Bold } from '@expo-google-fonts/barlow-condensed/700Bold';
import {
  StyleSheet,
  View,
  ScrollView,
  type TextInputInstance,
} from 'react-native';
import { SafeAreaView, SafeAreaProvider } from 'react-native-safe-area-context';
import {
  BillInput,
  Total,
  TipDial,
  PeopleStepper,
  RoundingPicker,
  TipBasePicker,
  ReceiptScanner,
  ReceiptList,
} from './src/components';
import { COLORS } from './src/constants/theme';
import { useTipCalculator } from './src/hooks/useTipCalculator';
import { useSavedReceipts } from './src/hooks/useSavedReceipts';
import { sendReceiptToWatch } from './src/utils/sendReceiptToWatch';

export default function App() {
  const {
    billAmount,
    setBillAmount,
    taxAmount,
    setTaxAmount,
    tipPercentage,
    setTipPercentage,
    roundingMode,
    setRoundingMode,
    roundingTarget,
    setRoundingTarget,
    tipBase,
    setTipBase,
    people,
    setPeople,
    tipAmount,
    totalAmount,
    perPersonAmount,
  } = useTipCalculator();
  const receipts = useSavedReceipts({ tax: parseFloat(taxAmount) || 0, tip: tipAmount, people });
  const billInputRef = useRef<TextInputInstance>(null);
  // On a load error, carry on with the system font rather than a blank screen.
  const [fontsLoaded, fontError] = useFonts({
    BarlowCondensed_500Medium,
    BarlowCondensed_600SemiBold,
    BarlowCondensed_700Bold,
  });

  if (!fontsLoaded && !fontError) return <View style={styles.safeArea} />;

  return (
    <SafeAreaProvider>
      <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
        {/* Fits without scrolling on most phones; small ones and large text scroll. */}
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.content}
          alwaysBounceVertical={false}
          automaticallyAdjustKeyboardInsets
          keyboardShouldPersistTaps="handled"
        >
          <View>
            <BillInput
              value={billAmount}
              onChangeText={(bill) => {
                receipts.stopFollowing();
                setBillAmount(bill);
              }}
              inputRef={billInputRef}
              accessory={
                <View style={styles.receiptLinks}>
                  <ReceiptScanner
                    onConfirm={(bill, tax, photo, place) => {
                      setBillAmount(bill);
                      setTaxAmount(tax);
                      sendReceiptToWatch(bill, tax);
                      receipts.confirmScan({ photo, place, bill: parseFloat(bill) });
                    }}
                    onNothingFound={() => billInputRef.current?.focus()}
                    compact={receipts.preference !== 'unasked'}
                  />
                  {/* Nothing to see there until the first scan has asked about saving. */}
                  {receipts.preference !== 'unasked' && (
                    <ReceiptList
                      saving={receipts.preference === 'on'}
                      onSavingChange={(on) => receipts.setPreference(on ? 'on' : 'off')}
                      onAmountsEdited={receipts.stopFollowing}
                    />
                  )}
                </View>
              }
            />
            <BillInput
              label={tipBase === 'afterTax' ? 'Tax & fees (tipped)' : 'Tax & fees (not tipped)'}
              value={taxAmount}
              onChangeText={setTaxAmount}
              small
            />
          </View>

          <Total totalAmount={totalAmount} tipAmount={tipAmount} tipPercentage={tipPercentage} />

          <PeopleStepper
            value={people}
            onValueChange={setPeople}
            perPersonAmount={perPersonAmount}
          />

          <RoundingPicker
            mode={roundingMode}
            onModeChange={setRoundingMode}
            target={roundingTarget}
            onTargetChange={setRoundingTarget}
          />

          {/* Both choices give the same tip with no tax, so only show it when there is some. */}
          {parseFloat(taxAmount) > 0 && <TipBasePicker value={tipBase} onChange={setTipBase} />}
        </ScrollView>
        {/* Outside the scroll view: always under your thumb, and turning never scrolls. */}
        <TipDial
          value={tipPercentage}
          onValueChange={setTipPercentage}
          tipAmount={tipAmount}
          totalAmount={totalAmount}
        />
        <StatusBar style="dark" />
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.mint,
  },
  scroll: {
    flex: 1,
  },
  receiptLinks: {
    flexDirection: 'row',
    columnGap: 14,
  },
  content: {
    flexGrow: 1,
    justifyContent: 'space-between',
    gap: 12,
    width: '100%',
    maxWidth: 480,
    alignSelf: 'center',
    paddingHorizontal: 22,
    paddingVertical: 12,
  },
});
