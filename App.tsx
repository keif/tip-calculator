import { useEffect, useRef, useState } from 'react';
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
  TipJar,
} from './src/components';
import { COLORS } from './src/constants/theme';
import { useTipCalculator } from './src/hooks/useTipCalculator';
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
  const billInputRef = useRef<TextInputInstance>(null);
  const [thanked, setThanked] = useState(false);
  useEffect(() => {
    if (!thanked) return;
    const timer = setTimeout(() => setThanked(false), 4000);
    return () => clearTimeout(timer);
  }, [thanked]);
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
              onChangeText={setBillAmount}
              inputRef={billInputRef}
              accessory={
                <ReceiptScanner
                  onConfirm={(bill, tax) => {
                    setBillAmount(bill);
                    setTaxAmount(tax);
                    sendReceiptToWatch(bill, tax);
                  }}
                  onNothingFound={() => billInputRef.current?.focus()}
                />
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

          <TipJar thanked={thanked} onThanks={() => setThanked(true)} />
        </ScrollView>
        {/* Outside the scroll view: always under your thumb, and turning never scrolls. */}
        <TipDial
          value={tipPercentage}
          onValueChange={setTipPercentage}
          tipAmount={tipAmount}
          totalAmount={totalAmount}
          wink={thanked}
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
