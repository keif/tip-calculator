import { useRef, useState } from 'react';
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
  TipDial,
  PeopleStepper,
  RoundingPicker,
  ReceiptScanner,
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
    people,
    setPeople,
    tipAmount,
    totalAmount,
    perPersonAmount,
  } = useTipCalculator();
  const [turningDial, setTurningDial] = useState(false);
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
      <SafeAreaView style={styles.safeArea}>
        {/* Fits without scrolling on most phones; small ones and large text scroll. */}
        <ScrollView
          contentContainerStyle={styles.content}
          alwaysBounceVertical={false}
          automaticallyAdjustKeyboardInsets
          scrollEnabled={!turningDial}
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
              label="Tax & fees (not tipped)"
              value={taxAmount}
              onChangeText={setTaxAmount}
              small
            />
          </View>

          <TipDial
            value={tipPercentage}
            onValueChange={setTipPercentage}
            tipAmount={tipAmount}
            totalAmount={totalAmount}
            onTurningChange={setTurningDial}
          />

          <PeopleStepper
            value={people}
            onValueChange={setPeople}
            // Shares round up to the cent; alone, match the total exactly.
            perPersonAmount={people === 1 ? totalAmount : perPersonAmount}
          />

          <RoundingPicker
            mode={roundingMode}
            onModeChange={setRoundingMode}
            target={roundingTarget}
            onTargetChange={setRoundingTarget}
          />
        </ScrollView>
        <StatusBar style="light" />
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  content: {
    flexGrow: 1,
    justifyContent: 'space-between',
    gap: 16,
    width: '100%',
    maxWidth: 480,
    alignSelf: 'center',
    paddingHorizontal: 22,
    paddingVertical: 12,
  },
});
