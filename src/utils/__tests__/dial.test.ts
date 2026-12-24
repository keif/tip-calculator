import { describe, expect, it } from '@jest/globals';
import { eyelid, gaze, percentToAngle, pointToAngle, turnDial } from '../dial';

describe('percentToAngle', () => {
  it.each([
    [0, -37.5],
    [15, 0],
    [20, 12.5],
    [30, 37.5],
  ])('puts %d%% at %d degrees', (percent, angle) => {
    expect(percentToAngle(percent)).toBe(angle);
  });
});

describe('pointToAngle', () => {
  it.each([
    ['up', 0, -100, 0],
    ['right', 100, 0, 90],
    ['left', -100, 0, -90],
  ])('reads %s', (_name, dx, dy, angle) => {
    expect(pointToAngle(dx, dy)).toBeCloseTo(angle);
  });
});

describe('turnDial', () => {
  it('adds 1% per 2.5 degrees clockwise and removes it the other way', () => {
    expect(turnDial(20, 0, 2.5)).toBe(21);
    expect(turnDial(20, 0, -2.5)).toBe(19);
  });

  it('keeps fractions so slow turns add up', () => {
    let percent = 20;
    for (let step = 0; step < 10; step += 1) percent = turnDial(percent, step * 0.25, (step + 1) * 0.25);
    expect(percent).toBeCloseTo(21);
  });

  it('stops at 0% and 30%', () => {
    expect(turnDial(29, 0, 45)).toBe(30);
    expect(turnDial(1, 0, -45)).toBe(0);
  });
});

describe('the face', () => {
  it('opens its eyes as the tip goes up', () => {
    expect(eyelid(0)).toBeCloseTo(0.62);
    expect(eyelid(20)).toBeCloseTo(0.344, 2);
    expect(eyelid(30)).toBe(0);
    for (let percent = 1; percent <= 30; percent += 1) {
      expect(eyelid(percent)).toBeLessThan(eyelid(percent - 1));
    }
  });

  it.each([
    [0, -1],
    [10, -1],
    [15, 0],
    [20, 1],
    [30, 1],
  ])('at %d%% looks %d', (percent, direction) => {
    expect(gaze(percent)).toBe(direction);
  });
});
