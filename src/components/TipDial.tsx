import React, { memo, useEffect, useRef } from 'react';
import {
  Animated,
  GestureResponderEvent,
  Keyboard,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';
import { TIP_PERCENT } from '../constants';
import { COLORS } from '../constants/theme';
import { money } from '../utils/money';
import { DEGREES_PER_PERCENT, eyelid, gaze, percentToAngle, pointToAngle, turnDial } from '../utils/dial';

interface TipDialProps {
  value: number;
  onValueChange: (value: number) => void;
  tipAmount: number;
  totalAmount: number;
  /** Closes one eye, to say thanks. */
  wink: boolean;
}

const MAX_WIDTH = 480;
// All relative to the coin's radius, so the coin matches the app icon at any size.
const RADIUS_TO_WIDTH = 0.677;
const VISIBLE = 0.894;
const EYES_UP = 0.49;
const EYE_RADIUS = 0.16;
const EYE_SPACING = 0.2;
/** On short screens, show less coin rather than crowd out the amounts. */
const MAX_SCREEN_SHARE = 0.28;
/** Room above the coin for the tick marks. */
const TICK_SPACE = 36;
// Angles swing wildly this close to the centre, so ignore the finger there.
const DEAD_ZONE = 80;

const TICKS = Array.from({ length: TIP_PERCENT.MAX - TIP_PERCENT.MIN + 1 }, (_, i) => TIP_PERCENT.MIN + i);
const REEDS = Array.from({ length: 110 }, (_, i) => (i * 360) / 110);

/** Places a mark on a circle around the parent's centre point. */
const onRim = (angle: number, distance: number) => ({
  transform: [{ rotate: `${angle}deg` }, { translateY: -distance }],
});

/** The milled edge. It never changes while turning, so only the parent rotates. */
const Reeds = memo(function Reeds({ radius }: { radius: number }) {
  return REEDS.map((angle) => (
    <View key={angle} style={[styles.reed, { left: radius - 2.5, top: radius - 10 }, onRim(angle, radius - 10)]} />
  ));
});

function Eye({ radius, percent, closed = false }: { radius: number; percent: number; closed?: boolean }) {
  const lid = (closed ? 1 : eyelid(percent)) * radius * 2;
  const pupil = radius / 2;
  return (
    <View style={{ width: radius * 2, height: radius * 2 }}>
      <View style={[styles.eyeOpening, { top: lid }]}>
        <View style={[styles.eyeball, { top: -lid, height: radius * 2, borderRadius: radius }]} />
        <View
          style={[
            styles.pupil,
            {
              top: pupil - lid,
              left: pupil + gaze(percent) * radius * 0.36,
              width: radius,
              height: radius,
              borderRadius: pupil,
            },
          ]}
        />
      </View>
      <View style={[styles.lid, { top: lid - 5, left: -radius * 0.2, right: -radius * 0.2 }]} />
    </View>
  );
}

/** The top of a coin, sunk into the bottom of the screen. Turn it to set the tip. */
export function TipDial({ value, onValueChange, tipAmount, totalAmount, wink }: TipDialProps) {
  const { width, height: screenHeight } = useWindowDimensions();
  const radius = Math.min(width, MAX_WIDTH) * RADIUS_TO_WIDTH;
  const visible = Math.min(radius * VISIBLE, screenHeight * MAX_SCREEN_SHARE);
  const centerX = width / 2;
  const centerY = TICK_SPACE + radius;
  const eyeRadius = radius * EYE_RADIUS;

  const drag = useRef({ originX: 0, originY: 0, angle: null as number | null, percent: 0, active: false });
  // Follows the finger between whole percentages, so the coin turns smoothly.
  const spin = useRef(new Animated.Value(value)).current;

  useEffect(() => {
    if (!drag.current.active) spin.setValue(value);
  }, [spin, value]);

  const angleOf = ({ nativeEvent }: GestureResponderEvent): number | null => {
    // Events report whichever finger moved, so a second one would make the tip jump.
    if (nativeEvent.touches.length > 1) return null;
    const dx = nativeEvent.pageX - drag.current.originX;
    const dy = nativeEvent.pageY - drag.current.originY;
    return Math.hypot(dx, dy) < DEAD_ZONE ? null : pointToAngle(dx, dy);
  };

  // Turning is relative: grab the coin anywhere and it moves with the finger.
  const startTurn = (event: GestureResponderEvent) => {
    const { pageX, pageY, locationX, locationY } = event.nativeEvent;
    drag.current.active = true;
    drag.current.originX = pageX - locationX + centerX;
    drag.current.originY = pageY - locationY + centerY;
    drag.current.percent = value;
    drag.current.angle = angleOf(event);
  };

  const turn = (event: GestureResponderEvent) => {
    const angle = angleOf(event);
    const previous = drag.current.angle;
    drag.current.angle = angle;
    if (angle === null || previous === null) return;
    drag.current.percent = turnDial(drag.current.percent, previous, angle);
    spin.setValue(drag.current.percent);
    onValueChange(Math.round(drag.current.percent));
  };

  const endTurn = () => {
    drag.current.active = false;
    spin.setValue(Math.round(drag.current.percent));
    Keyboard.dismiss();
  };

  const nudge = (step: number) =>
    onValueChange(Math.min(TIP_PERCENT.MAX, Math.max(TIP_PERCENT.MIN, value + step)));

  return (
    <View
      style={[styles.container, { height: TICK_SPACE + visible }]}
      pointerEvents="box-only"
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel="Tip percentage"
      accessibilityValue={{
        min: TIP_PERCENT.MIN,
        max: TIP_PERCENT.MAX,
        now: value,
        text: `${value}%, tip ${money.format(tipAmount)}, total ${money.format(totalAmount)}`,
      }}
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
      {TICKS.map((percent) => {
        const length = percent % 5 === 0 ? 20 : 11;
        return (
          <View
            key={percent}
            style={[
              styles.tick,
              { left: centerX - 1.75, top: centerY - length / 2, height: length },
              percent <= value && styles.tickOn,
              onRim(percentToAngle(percent), radius + 12 + length / 2),
            ]}
          />
        );
      })}

      <Animated.View
        style={[
          styles.coin,
          {
            left: centerX - radius,
            top: TICK_SPACE,
            width: radius * 2,
            height: radius * 2,
            borderRadius: radius,
            transform: [
              {
                rotate: spin.interpolate({
                  inputRange: [0, 1],
                  outputRange: ['0deg', `${DEGREES_PER_PERCENT}deg`],
                }),
              },
            ],
          },
        ]}
      >
        <Reeds radius={radius} />
        <View style={[styles.ring, { borderRadius: radius }]} />
      </Animated.View>

      <View
        style={[
          styles.eyes,
          { top: centerY - radius * EYES_UP - eyeRadius, gap: (EYE_SPACING - EYE_RADIUS) * 2 * radius },
        ]}
      >
        <Eye radius={eyeRadius} percent={value} />
        <Eye radius={eyeRadius} percent={value} closed={wink} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    overflow: 'hidden',
  },
  tick: {
    position: 'absolute',
    width: 3.5,
    borderRadius: 2,
    backgroundColor: COLORS.mintLine,
  },
  tickOn: {
    backgroundColor: COLORS.ink,
  },
  coin: {
    position: 'absolute',
    backgroundColor: COLORS.coin,
  },
  reed: {
    position: 'absolute',
    width: 5,
    height: 20,
    backgroundColor: COLORS.ink,
  },
  ring: {
    position: 'absolute',
    top: 36,
    right: 36,
    bottom: 36,
    left: 36,
    borderWidth: 5,
    borderColor: COLORS.ink,
  },
  eyes: {
    position: 'absolute',
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'center',
  },
  eyeOpening: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    left: 0,
    overflow: 'hidden',
  },
  eyeball: {
    position: 'absolute',
    right: 0,
    left: 0,
    backgroundColor: COLORS.white,
  },
  pupil: {
    position: 'absolute',
    backgroundColor: COLORS.ink,
  },
  lid: {
    position: 'absolute',
    height: 10,
    borderRadius: 5,
    backgroundColor: COLORS.ink,
  },
});
