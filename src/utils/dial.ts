import { TIP_PERCENT } from '../constants';

/** Degrees the coin turns per 1% of tip; 0-30% spans 300 degrees. */
export const DEGREES_PER_PERCENT = 10;

/** Where a percentage sits on the rim. 0 is straight up, clockwise positive. */
export function percentToAngle(percent: number): number {
  return (percent - (TIP_PERCENT.MIN + TIP_PERCENT.MAX) / 2) * DEGREES_PER_PERCENT;
}

/** Angle of a point relative to the coin's centre, same convention as above. */
export function pointToAngle(dx: number, dy: number): number {
  return (Math.atan2(dx, -dy) * 180) / Math.PI;
}

/**
 * New unrounded tip after the finger moves between two angles. Takes the short
 * way round, so crossing the bottom (180 to -180) doesn't jump, and stops at
 * the limits.
 */
export function turnDial(percent: number, fromAngle: number, toAngle: number): number {
  let delta = toAngle - fromAngle;
  if (delta > 180) delta -= 360;
  if (delta < -180) delta += 360;
  return Math.min(TIP_PERCENT.MAX, Math.max(TIP_PERCENT.MIN, percent + delta / DEGREES_PER_PERCENT));
}
