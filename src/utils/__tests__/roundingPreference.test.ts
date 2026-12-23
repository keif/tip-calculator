import { describe, expect, it, jest } from '@jest/globals';

// The native half isn't there under Jest; these tests pass their own store anyway.
jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
import { loadRoundingPreference, saveRoundingPreference } from '../roundingPreference';

function memoryStore(initial: string | null = null) {
  let value = initial;
  return {
    getItem: async () => value,
    setItem: async (_key: string, next: string) => {
      value = next;
    },
  };
}

describe('rounding preference', () => {
  it('loads what was saved', async () => {
    const store = memoryStore();
    await saveRoundingPreference({ mode: 'up', target: 'person', tipBase: 'afterTax' }, store);
    expect(await loadRoundingPreference(store)).toEqual({ mode: 'up', target: 'person', tipBase: 'afterTax' });
  });

  it('tips before tax when the tip-on choice is missing or unrecognised', async () => {
    for (const tipBase of [undefined, null, '', 'sideways', '<img onerror=alert(1)>']) {
      const store = memoryStore(JSON.stringify({ mode: 'down', target: 'total', tipBase }));
      expect(await loadRoundingPreference(store)).toEqual({ mode: 'down', target: 'total', tipBase: 'beforeTax' });
    }
  });

  it('has nothing on a first launch', async () => {
    expect(await loadRoundingPreference(memoryStore())).toBeNull();
  });

  it('ignores anything it does not recognise', async () => {
    const saved = [
      '',
      'not json',
      'null',
      '42',
      '[]',
      '{}',
      '{"mode":"up"}',
      '{"target":"total"}',
      '{"mode":"sideways","target":"total"}',
      '{"mode":"up","target":"<script>alert(1)</script>"}',
      '{"mode":null,"target":"total"}',
      '{"mode":"constructor","target":"toString"}',
    ];
    for (const raw of saved) {
      expect(await loadRoundingPreference(memoryStore(raw))).toBeNull();
    }
  });

  it('treats a storage failure as nothing saved', async () => {
    const broken = {
      getItem: () => Promise.reject(new Error('disk')),
      setItem: () => Promise.reject(new Error('disk')),
    };
    expect(await loadRoundingPreference(broken)).toBeNull();
    await expect(saveRoundingPreference({ mode: 'down', target: 'tip', tipBase: 'beforeTax' }, broken)).resolves.toBeUndefined();
  });
});
