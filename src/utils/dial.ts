import { TIP_PERCENT } from '../constants';

/**
 * Degrees the coin turns per 1% of tip. Only the top of the coin is on screen,
 * so 0-30% has to fit in the 75 degrees of rim you can see.
 */
export const DEGREES_PER_PERCENT = 2.5;

const MIDDLE = (TIP_PERCENT.MIN + TIP_PERCENT.MAX) / 2;

/** Where a percentage sits on the rim. 0 is straight up, clockwise positive. */
export function percentToAngle(percent: number): number {
  return (percent - MIDDLE) * DEGREES_PER_PERCENT;
}

/** Angle of a point relative to the coin's centre, same convention as above. */
export function pointToAngle(dx: number, dy: number): number {
  return (Math.atan2(dx, -dy) * 180) / Math.PI;
}

/** New unrounded tip after the finger moves between two angles, stopping at the limits. */
export function turnDial(percent: number, fromAngle: number, toAngle: number): number {
  const turned = percent + (toAngle - fromAngle) / DEGREES_PER_PERCENT;
  return Math.min(TIP_PERCENT.MAX, Math.max(TIP_PERCENT.MIN, turned));
}

/**
 * How much of each eye the lid covers, 0 (wide open) to 1. Squared so the coin
 * stays unimpressed through the usual range and only opens up past 20%.
 */
export function eyelid(percent: number): number {
  return 0.62 * (1 - (percent / TIP_PERCENT.MAX) ** 2);
}

/** Which way the eyes look: -1 left, 0 straight at you, 1 right. Follows the tip. */
export function gaze(percent: number): number {
  return Math.min(1, Math.max(-1, (percent - MIDDLE) / 5));
}
