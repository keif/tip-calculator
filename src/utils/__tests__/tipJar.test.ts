/// <reference types="node" />
import { describe, expect, it, jest } from '@jest/globals';
import { readFileSync } from 'fs';
import { join } from 'path';
import type { Tip, TipJarModule } from '../../../modules/tip-jar';
import { leaveTip, loadTips } from '../tipJar';

const TIPS: Tip[] = [{ id: 'small', price: '$0.99' }];

describe('loadTips', () => {
  it('returns what the store offers', async () => {
    expect(await loadTips({ getTips: async () => TIPS })).toEqual(TIPS);
  });

  it('offers nothing when the store fails, is empty or is missing (web, Android, Jest)', async () => {
    const offline = { getTips: () => Promise.reject(new Error('offline')) };
    expect(await loadTips(offline)).toEqual([]);
    expect(await loadTips({ getTips: async () => [] })).toEqual([]);
    expect(await loadTips(null)).toEqual([]);
  });
});

describe('leaveTip', () => {
  it('buys the chosen tip once and passes on the outcome', async () => {
    for (const outcome of ['thanks', 'pending', 'cancelled'] as const) {
      const buy = jest.fn<TipJarModule['leaveTip']>().mockResolvedValue(outcome);
      expect(await leaveTip('small', { leaveTip: buy })).toBe(outcome);
      expect(buy.mock.calls).toEqual([['small']]);
    }
  });

  it('reports a failed purchase instead of throwing', async () => {
    const broken = { leaveTip: () => Promise.reject(new Error('declined')) };
    expect(await leaveTip('small', broken)).toBe('failed');
    expect(await leaveTip('small', null)).toBe('failed');
  });
});

describe('product IDs', () => {
  it('are the same in the module and the local StoreKit test file', () => {
    const dir = join(__dirname, '../../../modules/tip-jar');
    const swift = readFileSync(join(dir, 'ios/TipJarModule.swift'), 'utf8');
    const config = JSON.parse(readFileSync(join(dir, 'Tips.storekit'), 'utf8'));
    expect(swift.match(/com\.ikeif\.tipcalculator\.tip\.\w+/g)).toEqual(
      config.products.map((product: { productID: string }) => product.productID),
    );
  });
});
