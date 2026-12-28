import React, { useEffect, useState } from 'react';
import { AccessibilityInfo, ActionSheetIOS, Alert, AppState, StyleSheet, Text, TouchableOpacity } from 'react-native';
import type { Tip } from '../../modules/tip-jar';
import { COLORS, FONTS } from '../constants/theme';
import { leaveTip, loadTips } from '../utils/tipJar';

interface TipJarProps {
  /** Shows the thank-you in place of the invitation. */
  thanked: boolean;
  onThanks: () => void;
}

const THANKS = "Thanks! That's more than just the tip.";

/** One quiet line offering to tip the developer. It never prompts by itself. */
export function TipJar({ thanked, onThanks }: TipJarProps) {
  const [tips, setTips] = useState<Tip[]>([]);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const load = async () => {
      const found = await loadTips();
      // Keep what's already on screen if a later attempt fails.
      if (found.length > 0) setTips(found);
    };
    load();
    // Launching offline shouldn't hide the tip jar until the next launch.
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') load();
    });
    return () => subscription.remove();
  }, []);

  // Nothing to sell: web, Android, offline, or purchases are restricted.
  if (tips.length === 0) return null;

  const buy = async (tip: Tip) => {
    setBusy(true);
    const outcome = await leaveTip(tip.id);
    setBusy(false);
    if (outcome === 'thanks') {
      AccessibilityInfo.announceForAccessibility(THANKS);
      onThanks();
    } else if (outcome === 'pending') {
      Alert.alert('Waiting for approval', 'Your tip goes through once the purchase is approved.');
    } else if (outcome === 'failed') {
      Alert.alert("That didn't go through", "The App Store couldn't complete the tip. Try again later.");
    }
  };

  const chooseTip = () =>
    ActionSheetIOS.showActionSheetWithOptions(
      {
        title: 'Leave a tip for Jason',
        message: "It's a thank-you and doesn't unlock anything.",
        options: [...tips.map((tip) => tip.price), 'Cancel'],
        cancelButtonIndex: tips.length,
      },
      (index) => {
        if (tips[index]) buy(tips[index]);
      },
    );

  return (
    <TouchableOpacity
      style={styles.container}
      onPress={chooseTip}
      disabled={busy || thanked}
      accessibilityRole="button"
    >
      <Text style={styles.text} maxFontSizeMultiplier={1.2}>
        {thanked ? (
          THANKS
        ) : (
          <>
            Enjoyed just the tip? <Text style={styles.link}>Leave one for Jason.</Text>
          </>
        )}
      </Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    minHeight: 44,
    justifyContent: 'center',
  },
  text: {
    fontFamily: FONTS.medium,
    fontSize: 18,
    color: COLORS.muted,
  },
  link: {
    fontFamily: FONTS.semibold,
    color: COLORS.ink,
    textDecorationLine: 'underline',
  },
});
