import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { act, renderHook } from '@testing-library/react-native';
import { Alert } from 'react-native';

jest.mock('../../../modules/receipt-ocr', () => ({ __esModule: true, default: {} }));
jest.mock('../../utils/savedReceipts', () => ({
  cleanUpReceipts: jest.fn(),
  discardPhoto: jest.fn(),
  saveReceipt: jest.fn(),
  updateReceipt: jest.fn(),
}));
jest.mock('../../utils/savingPreference', () => ({
  loadSavingPreference: jest.fn(),
  storeSavingPreference: jest.fn(),
}));

import { discardPhoto, SavedReceipt, saveReceipt, updateReceipt } from '../../utils/savedReceipts';
import { loadSavingPreference, storeSavingPreference } from '../../utils/savingPreference';
import { useSavedReceipts } from '../useSavedReceipts';

const load = jest.mocked(loadSavingPreference);
const save = jest.mocked(saveReceipt);
const update = jest.mocked(updateReceipt);
const alert = jest.spyOn(Alert, 'alert');

const PHOTO = 'file:///picked.jpg';
const scan = { photo: PHOTO, place: 'Taco Place', bill: 40 };
const receipt = { id: 'one' } as SavedReceipt;
const screen = { tax: 3, tip: 8, people: 1 };

beforeEach(() => {
  jest.resetAllMocks();
  alert.mockImplementation(() => {});
  load.mockResolvedValue('on');
  save.mockResolvedValue(receipt);
  update.mockReturnValue(receipt);
});

afterEach(() => {
  jest.restoreAllMocks();
  jest.spyOn(Alert, 'alert');
});

async function start() {
  const hook = await renderHook((props: typeof screen) => useSavedReceipts(props), { initialProps: screen });
  await act(async () => {});
  return {
    ...hook,
    scan: (next = scan) => act(async () => hook.result.current.confirmScan({ ...next })),
    show: async (props: typeof screen) => {
      await hook.rerender(props);
    },
  };
}

/** Taps a button in the latest alert. */
const tap = (label: string) =>
  act(async () => {
    const buttons = jest.mocked(Alert.alert).mock.lastCall?.[2];
    buttons?.find((button) => button.text === label)?.onPress?.();
  });

describe('asking to save', () => {
  it('asks once after the first scan, then saves this one and later ones', async () => {
    load.mockResolvedValue('unasked');
    const { result, scan } = await start();
    expect(result.current.preference).toBe('unasked');
    await scan();
    expect(save).not.toHaveBeenCalled();
    await tap('Keep receipts');
    expect(save).toHaveBeenCalledTimes(1);
    expect(storeSavingPreference).toHaveBeenCalledWith('on');
    expect(result.current.preference).toBe('on');
    await scan();
    expect(save).toHaveBeenCalledTimes(2);
    expect(Alert.alert).toHaveBeenCalledTimes(1);
  });

  it('never asks again after "Not now", and discards the photos', async () => {
    load.mockResolvedValue('unasked');
    const { scan } = await start();
    await scan();
    await tap('Not now');
    await scan();
    expect(Alert.alert).toHaveBeenCalledTimes(1);
    expect(save).not.toHaveBeenCalled();
    expect(discardPhoto).toHaveBeenCalledTimes(2);
  });

  it('follows the switch in the list', async () => {
    const { result, scan } = await start();
    await act(async () => result.current.setPreference('off'));
    await scan();
    expect(save).not.toHaveBeenCalled();
    await act(async () => result.current.setPreference('on'));
    await scan();
    expect(save).toHaveBeenCalledTimes(1);
  });
});

describe('following the screen', () => {
  it('saves what the screen shows, then each change', async () => {
    const { scan, show } = await start();
    await scan();
    expect(save).toHaveBeenCalledWith(PHOTO, expect.objectContaining({ bill: 40, ...screen, place: 'Taco Place' }));
    expect(discardPhoto).toHaveBeenCalledWith(PHOTO);
    await show({ tax: 3, tip: 10, people: 2 });
    expect(update).toHaveBeenLastCalledWith('one', { tax: 3, tip: 10, people: 2 });
  });

  it('keeps a tip chosen while the photo is still being saved', async () => {
    let finish: (value: SavedReceipt) => void = () => {};
    save.mockReturnValue(new Promise((resolve) => (finish = resolve)));
    const { scan, show, result } = await start();
    await scan();
    await show({ ...screen, tip: 12 });
    // Clearing the bill afterwards must not wipe the tip.
    await act(async () => result.current.stopFollowing());
    await show({ ...screen, tip: 0 });
    await act(async () => finish(receipt));
    expect(update).toHaveBeenLastCalledWith('one', { ...screen, tip: 12 });
  });

  it('stops when the bill is typed over', async () => {
    const { result, scan, show } = await start();
    await scan();
    update.mockClear();
    await act(async () => result.current.stopFollowing());
    await show({ ...screen, tip: 1 });
    expect(update).not.toHaveBeenCalled();
  });

  it('stops only for the receipt whose tip was edited in the list', async () => {
    const { result, scan, show } = await start();
    await scan();
    await act(async () => result.current.stopFollowing('another'));
    await show({ ...screen, tip: 1 });
    expect(update).toHaveBeenLastCalledWith('one', { ...screen, tip: 1 });
    update.mockClear();
    await act(async () => result.current.stopFollowing('one'));
    await show({ ...screen, tip: 2 });
    expect(update).not.toHaveBeenCalled();
  });

  it('moves on to the next scan', async () => {
    const { scan: scanAgain, show } = await start();
    await scanAgain();
    save.mockResolvedValue({ id: 'two' } as SavedReceipt);
    await scanAgain();
    update.mockClear();
    await show({ ...screen, tip: 5 });
    expect(update.mock.calls).toEqual([['two', { ...screen, tip: 5 }]]);
  });

  it('stops after three hours', async () => {
    const { scan, show } = await start();
    const now = Date.now();
    const clock = jest.spyOn(Date, 'now').mockReturnValue(now);
    await scan();
    clock.mockReturnValue(now + 2.9 * 60 * 60 * 1000);
    await show({ ...screen, tip: 4 });
    expect(update).toHaveBeenLastCalledWith('one', { ...screen, tip: 4 });
    update.mockClear();
    clock.mockReturnValue(now + 3.1 * 60 * 60 * 1000);
    await show({ ...screen, tip: 5 });
    expect(update).not.toHaveBeenCalled();
  });

  it('stops when the receipt was deleted, and carries on after a failed write', async () => {
    const { scan, show } = await start();
    await scan();
    update.mockImplementationOnce(() => {
      throw new Error('disk full');
    });
    await show({ ...screen, tip: 1 });
    update.mockReturnValue(null);
    await show({ ...screen, tip: 2 });
    update.mockClear();
    await show({ ...screen, tip: 3 });
    expect(update).not.toHaveBeenCalled();
  });
});

it('says so when saving fails, and still discards the photo', async () => {
  save.mockRejectedValue(new Error('disk full'));
  const { scan, show } = await start();
  await scan();
  expect(Alert.alert).toHaveBeenCalledWith("Receipt wasn't saved", expect.any(String));
  expect(discardPhoto).toHaveBeenCalledTimes(1);
  await show({ ...screen, tip: 1 });
  expect(update).not.toHaveBeenCalled();
});
