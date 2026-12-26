import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import type { RoundingPreference } from '../../utils/roundingPreference';
import { loadRoundingPreference, saveRoundingPreference } from '../../utils/roundingPreference';
import { useTipCalculator } from '../useTipCalculator';

jest.mock('../../utils/roundingPreference', () => ({
  loadRoundingPreference: jest.fn(),
  saveRoundingPreference: jest.fn(),
}));

const load = jest.mocked(loadRoundingPreference);
const save = jest.mocked(saveRoundingPreference);

/** A load that finishes only when the test says so. */
function slowLoad() {
  let finish: (value: RoundingPreference | null) => void = () => {};
  load.mockReturnValue(new Promise((resolve) => (finish = resolve)));
  return (value: RoundingPreference | null) => act(async () => finish(value));
}

beforeEach(() => {
  load.mockReset();
  save.mockReset();
});

describe('remembered rounding', () => {
  it('starts with the saved choice, without saving it again', async () => {
    load.mockResolvedValue({ mode: 'up', target: 'total', tipBase: 'afterTax' });
    const { result } = await renderHook(() => useTipCalculator());
    await waitFor(() => expect(result.current.roundingMode).toBe('up'));
    expect(result.current.roundingTarget).toBe('total');
    expect(result.current.tipBase).toBe('afterTax');
    expect(save).not.toHaveBeenCalled();
  });

  it('keeps the defaults on a first launch', async () => {
    load.mockResolvedValue(null);
    const { result } = await renderHook(() => useTipCalculator());
    await act(async () => {});
    expect(result.current.roundingMode).toBe('none');
    expect(result.current.roundingTarget).toBe('tip');
    expect(save).not.toHaveBeenCalled();
  });

  it('saves each choice', async () => {
    load.mockResolvedValue(null);
    const { result } = await renderHook(() => useTipCalculator());
    await act(async () => result.current.setRoundingTarget('person'));
    await act(async () => result.current.setRoundingMode('down'));
    expect(save).toHaveBeenLastCalledWith({ mode: 'down', target: 'person', tipBase: 'beforeTax' });
  });

  it('lets a tap made before the saved choice loads win', async () => {
    const finish = slowLoad();
    const { result } = await renderHook(() => useTipCalculator());
    await act(async () => result.current.setRoundingMode('down'));
    await finish({ mode: 'up', target: 'total', tipBase: 'afterTax' });
    expect(result.current.roundingMode).toBe('down');
    expect(result.current.roundingTarget).toBe('tip');
    expect(save).toHaveBeenLastCalledWith({ mode: 'down', target: 'tip', tipBase: 'beforeTax' });
  });

  it('remembers tipping after tax, and uses it in the tip', async () => {
    load.mockResolvedValue(null);
    const { result } = await renderHook(() => useTipCalculator());
    await act(async () => {
      result.current.setBillAmount('40');
      result.current.setTaxAmount('10');
    });
    expect(result.current.tipAmount).toBeCloseTo(8, 9);
    await act(async () => result.current.setTipBase('afterTax'));
    expect(result.current.tipAmount).toBeCloseTo(10, 9);
    expect(save).toHaveBeenLastCalledWith({ mode: 'none', target: 'tip', tipBase: 'afterTax' });
  });

  it('saves a tap on the choice that is already selected', async () => {
    const finish = slowLoad();
    const { result } = await renderHook(() => useTipCalculator());
    await act(async () => result.current.setRoundingMode('none'));
    await finish({ mode: 'up', target: 'total', tipBase: 'afterTax' });
    expect(result.current.roundingMode).toBe('none');
    expect(save).toHaveBeenLastCalledWith({ mode: 'none', target: 'tip', tipBase: 'beforeTax' });
  });
});
