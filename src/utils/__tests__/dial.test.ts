import { describe, expect, it } from '@jest/globals';
import { percentToAngle, pointToAngle, turnDial } from '../dial';

describe('percentToAngle', () => {
  it.each([
    [0, -150],
    [15, 0],
    [20, 50],
    [30, 150],
  ])('puts %d%% at %d degrees', (percent, angle) => {
    expect(percentToAngle(percent)).toBe(angle);
  });
});

describe('pointToAngle', () => {
  it.each([
    ['up', 0, -100, 0],
    ['right', 100, 0, 90],
    ['down', 0, 100, 180],
    ['left', -100, 0, -90],
  ])('reads %s', (_name, dx, dy, angle) => {
    expect(pointToAngle(dx, dy)).toBeCloseTo(angle);
  });
});

describe('turnDial', () => {
  it('adds 1% per 10 degrees clockwise and removes it the other way', () => {
    expect(turnDial(20, 0, 10)).toBe(21);
    expect(turnDial(20, 0, -10)).toBe(19);
  });

  it('takes the short way across the bottom in both directions', () => {
    expect(turnDial(20, 175, -175)).toBe(21);
    expect(turnDial(20, -175, 175)).toBe(19);
  });

  it('keeps fractions so slow turns add up', () => {
    let percent = 20;
    for (let angle = 0; angle < 10; angle += 1) percent = turnDial(percent, angle, angle + 1);
    expect(percent).toBeCloseTo(21);
  });

  it('stops at 0% and 30%', () => {
    expect(turnDial(29, 0, 90)).toBe(30);
    expect(turnDial(1, 0, -90)).toBe(0);
  });
});
