import React, { useRef } from 'react';
import {
  GestureResponderEvent,
  Keyboard,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { TIP_PERCENT } from '../constants';
import { COLORS, FONTS } from '../constants/theme';
import { percentToAngle, pointToAngle, turnDial } from '../utils/dial';

interface TipDialProps {
  value: number;
  onValueChange: (value: number) => void;
  tipAmount: number;
  totalAmount: number;
  /** True while a finger is on the coin, so the page can stop scrolling. */
  onTurningChange: (turning: boolean) => void;
}

const MAX_SIZE = 310;
const SIDE_MARGIN = 22;
// Angles swing wildly this close to the centre, so ignore the finger there.
const DEAD_ZONE = 24;
const TICKS = Array.from({ length: TIP_PERCENT.MAX - TIP_PERCENT.MIN + 1 }, (_, i) => TIP_PERCENT.MIN + i);

export function TipDial({
  value,
  onValueChange,
  tipAmount,
  totalAmount,
  onTurningChange,
}: TipDialProps) {
  const { width } = useWindowDimensions();
  const size = Math.min(MAX_SIZE, width - SIDE_MARGIN * 2);
  const drag = useRef({ centerX: 0, centerY: 0, angle: null as number | null, percent: 0 });

  const angleOf = ({ nativeEvent }: GestureResponderEvent): number | null => {
    // Events report whichever finger moved, so a second one would make the tip jump.
    if (nativeEvent.touches.length > 1) return null;
    const dx = nativeEvent.pageX - drag.current.centerX;
    const dy = nativeEvent.pageY - drag.current.centerY;
    return Math.hypot(dx, dy) < DEAD_ZONE ? null : pointToAngle(dx, dy);
  };

  // Turning is relative: grab the coin anywhere and it moves with the finger.
  const startTurn = (event: GestureResponderEvent) => {
    onTurningChange(true);
    const { pageX, pageY, locationX, locationY } = event.nativeEvent;
    drag.current.centerX = pageX - locationX + size / 2;
    drag.current.centerY = pageY - locationY + size / 2;
    drag.current.percent = value;
    drag.current.angle = angleOf(event);
  };

  const turn = (event: GestureResponderEvent) => {
    const angle = angleOf(event);
    const previous = drag.current.angle;
    drag.current.angle = angle;
    if (angle === null || previous === null) return;
    drag.current.percent = turnDial(drag.current.percent, previous, angle);
    onValueChange(Math.round(drag.current.percent));
  };

  // Closing the keyboard can shift the page, so wait until the finger is up.
  const endTurn = () => {
    onTurningChange(false);
    Keyboard.dismiss();
  };

  const nudge = (step: number) =>
    onValueChange(Math.min(TIP_PERCENT.MAX, Math.max(TIP_PERCENT.MIN, value + step)));

  return (
    <View style={[styles.container, { width: size, height: size }]}>
      <View
        style={StyleSheet.absoluteFill}
        pointerEvents="box-only"
        accessible
        accessibilityRole="adjustable"
        accessibilityLabel="Tip percentage"
        accessibilityValue={{ min: TIP_PERCENT.MIN, max: TIP_PERCENT.MAX, now: value, text: `${value}%` }}
        accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
        onAccessibilityAction={({ nativeEvent }) =>
          nudge(nativeEvent.actionName === 'increment' ? TIP_PERCENT.STEP : -TIP_PERCENT.STEP)
        }
        onStartShouldSetResponder={() => true}
        onResponderTerminationRequest={() => false}
        onResponderGrant={startTurn}
        onResponderMove={turn}
        onResponderRelease={endTurn}
        onResponderTerminate={endTurn}
      >
        {TICKS.map((percent) => (
          <View
            key={percent}
            style={[styles.spoke, { transform: [{ rotate: `${percentToAngle(percent)}deg` }] }]}
          >
            <View
              style={[
                styles.tick,
                percent % 5 === 0 && styles.tickMajor,
                percent <= value && styles.tickOn,
              ]}
            />
          </View>
        ))}
        <View style={[styles.coin, { borderRadius: size / 2 }]}>
          <View style={[styles.ring, { borderRadius: size / 2 }]} />
        </View>
        <View style={[styles.spoke, { transform: [{ rotate: `${percentToAngle(value)}deg` }] }]}>
          <View style={styles.marker} />
        </View>
      </View>

      <View style={styles.face} pointerEvents="none">
        <Text style={styles.label} maxFontSizeMultiplier={1.2}>
          Total
        </Text>
        <Text style={styles.total} numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1}>
          ${totalAmount.toFixed(2)}
        </Text>
        <Text style={styles.percent} maxFontSizeMultiplier={1.2}>
          {value}% tip
        </Text>
        <Text style={styles.label} maxFontSizeMultiplier={1.2}>
          ${tipAmount.toFixed(2)}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignSelf: 'center',
  },
  spoke: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
  },
  tick: {
    marginTop: 8,
    width: 3,
    height: 8,
    borderRadius: 2,
    backgroundColor: COLORS.outline,
  },
  tickMajor: {
    marginTop: 2,
    height: 14,
  },
  tickOn: {
    backgroundColor: COLORS.gold,
  },
  coin: {
    position: 'absolute',
    top: 27,
    right: 27,
    bottom: 27,
    left: 27,
    backgroundColor: COLORS.goldDeep,
    backgroundImage: `linear-gradient(to bottom, ${COLORS.gold}, ${COLORS.goldDeep})`,
  },
  ring: {
    position: 'absolute',
    top: 28,
    right: 28,
    bottom: 28,
    left: 28,
    borderWidth: 2,
    borderColor: COLORS.engraving,
  },
  marker: {
    marginTop: 32,
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: COLORS.ink,
  },
  face: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 66,
  },
  label: {
    fontFamily: FONTS.semibold,
    fontSize: 22,
    lineHeight: 26,
    color: COLORS.ink,
  },
  total: {
    fontFamily: FONTS.bold,
    fontSize: 60,
    lineHeight: 64,
    color: COLORS.ink,
  },
  percent: {
    fontFamily: FONTS.semibold,
    fontSize: 26,
    lineHeight: 30,
    color: COLORS.ink,
  },
});
