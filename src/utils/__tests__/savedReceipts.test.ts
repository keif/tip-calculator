/// <reference types="node" />
import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import * as fs from 'fs';

jest.mock('expo-file-system', () => require('../../testing/diskFileSystem'));
jest.mock('../../../modules/receipt-ocr', () => ({
  __esModule: true,
  default: { savePhoto: jest.fn() },
}));

import ReceiptOcr from '../../../modules/receipt-ocr';
import { File, root } from '../../testing/diskFileSystem';
import {
  cleanUpReceipts,
  deleteAllReceipts,
  deleteReceipt,
  discardPhoto,
  hasStoredReceipts,
  listReceipts,
  receiptAmounts,
  receiptPhoto,
  SavedReceipt,
  saveReceipt,
  updateReceipt,
} from '../savedReceipts';

const savePhoto = jest.mocked(ReceiptOcr!.savePhoto);
const receipts = `${root}/Documents/receipts`;
const picked = `${root}/Caches/ImagePicker/photo.jpg`;

const details = {
  scannedAt: '2026-12-30T19:00:00.000Z',
  currency: 'USD',
  bill: 40,
  tax: 3.2,
  tip: 8,
  people: 1,
  place: 'Taco Place',
};

beforeEach(() => {
  fs.rmSync(root, { recursive: true, force: true });
  fs.mkdirSync(`${root}/Documents`, { recursive: true });
  fs.mkdirSync(`${root}/Caches/ImagePicker`, { recursive: true });
  fs.writeFileSync(picked, 'photo');
  savePhoto.mockReset();
  savePhoto.mockImplementation(async (from, to) =>
    fs.copyFileSync(from.replace('file://', ''), to.replace('file://', '')),
  );
});

const save = (changes: Partial<typeof details> = {}) => saveReceipt(`file://${picked}`, { ...details, ...changes });

describe('saving receipts', () => {
  it('has none on a first launch', () => {
    expect(listReceipts()).toEqual([]);
    expect(() => deleteAllReceipts()).not.toThrow();
  });

  it('saves the photo and details', async () => {
    const saved = await save();
    expect(listReceipts()).toEqual([{ ...details, version: 1, id: saved.id, counts: 'share', note: '' }]);
    expect(fs.readFileSync(receiptPhoto(saved.id)!.replace('file://', ''), 'utf8')).toBe('photo');
  });

  it('lists the newest first, and keeps receipts scanned at the same moment', async () => {
    await save({ place: 'Middle' });
    await save({ place: 'Oldest', scannedAt: '2025-01-01T00:00:00.000Z' });
    await save({ place: 'Newest', scannedAt: '2027-01-01T00:00:00.000Z' });
    await save({ place: 'Middle' });
    expect(listReceipts().map((receipt) => receipt.place)).toEqual(['Newest', 'Middle', 'Middle', 'Oldest']);
  });

  it('leaves nothing behind when the photo or details cannot be written', async () => {
    savePhoto.mockRejectedValueOnce(new Error('disk full'));
    await expect(save()).rejects.toThrow('disk full');
    expect(fs.readdirSync(receipts)).toEqual([]);

    // Takes the folder away, so writing the details fails.
    savePhoto.mockImplementationOnce(async (_from, to) =>
      fs.rmSync(to.replace('file://', '').replace('/photo.jpg', ''), { recursive: true }),
    );
    await expect(save()).rejects.toThrow();
    expect(listReceipts()).toEqual([]);
  });

  it('changes only what it is given', async () => {
    const { id } = await save();
    updateReceipt(id, { note: 'Lunch with "Sam"\n<b>=1+1</b>' });
    updateReceipt(id, { tip: 0, people: 3 });
    expect(listReceipts()[0]).toMatchObject({
      tip: 0,
      people: 3,
      place: 'Taco Place',
      note: 'Lunch with "Sam"\n<b>=1+1</b>',
    });
  });

  it('does not bring a deleted receipt back', async () => {
    const { id } = await save();
    await save({ place: 'Other' });
    deleteReceipt(id);
    expect(updateReceipt(id, { tip: 1 })).toBeNull();
    expect(listReceipts().map((receipt) => receipt.place)).toEqual(['Other']);
    deleteAllReceipts();
    expect(listReceipts()).toEqual([]);
  });

  it('says when the photo is missing', async () => {
    const { id } = await save();
    fs.rmSync(`${receipts}/${id}/photo.jpg`);
    expect(receiptPhoto(id)).toBeNull();
    expect(listReceipts()).toHaveLength(1);
  });
});

describe('damaged and unfinished receipts', () => {
  it('skips what it cannot read without losing the rest', async () => {
    await save();
    const bad = [
      '',
      'not json',
      'null',
      '[]',
      '{}',
      JSON.stringify({ ...details, version: 2 }),
      JSON.stringify({ ...details, version: 1, bill: '40' }),
      JSON.stringify({ ...details, version: 1, tip: null }),
      JSON.stringify({ ...details, version: 1, people: 0 }),
      JSON.stringify({ ...details, version: 1, scannedAt: 'yesterday' }),
    ];
    bad.forEach((text, index) => {
      fs.mkdirSync(`${receipts}/bad-${index}`);
      fs.writeFileSync(`${receipts}/bad-${index}/receipt.json`, text);
    });
    fs.writeFileSync(`${receipts}/stray.txt`, 'x');
    expect(listReceipts()).toHaveLength(1);
    // Kept, since a later version of the app may be able to read them.
    cleanUpReceipts();
    expect(fs.readdirSync(receipts)).toHaveLength(bad.length + 2);
  });

  it('can still delete everything when only damaged receipts are left', async () => {
    expect(hasStoredReceipts()).toBe(false);
    const damaged = await save();
    const { id } = await save();
    fs.writeFileSync(`${receipts}/${damaged.id}/receipt.json`, 'not json');
    deleteReceipt(id);
    cleanUpReceipts();
    expect(listReceipts()).toEqual([]);
    expect(receiptPhoto(damaged.id)).not.toBeNull();
    expect(hasStoredReceipts()).toBe(true);

    deleteAllReceipts();
    expect(receiptPhoto(damaged.id)).toBeNull();
    expect(hasStoredReceipts()).toBe(false);
  });

  it('has nothing stored once the last receipt is deleted', async () => {
    const { id } = await save();
    deleteReceipt(id);
    expect(hasStoredReceipts()).toBe(false);
  });

  it('survives closing at any point of an update', async () => {
    const { id } = await save();
    const file = `${receipts}/${id}/receipt.json`;
    const next = `${receipts}/${id}/receipt.next.json`;
    const whole = fs.readFileSync(file, 'utf8');

    fs.writeFileSync(next, whole.slice(0, 20));
    cleanUpReceipts();
    expect(listReceipts()[0].tip).toBe(8);

    fs.writeFileSync(next, whole.replace('"tip":8', '"tip":9'));
    fs.rmSync(file);
    cleanUpReceipts();
    expect(listReceipts()[0].tip).toBe(9);
    updateReceipt(id, { tip: 10 });
    expect(listReceipts()[0].tip).toBe(10);
    expect(fs.existsSync(next)).toBe(false);
  });

  it('keeps a recovered receipt when the next update is interrupted too', async () => {
    const { id } = await save();
    fs.renameSync(`${receipts}/${id}/receipt.json`, `${receipts}/${id}/receipt.next.json`);
    const write = jest.spyOn(File.prototype, 'writeSync').mockImplementationOnce(function (this: File, text) {
      fs.writeFileSync(this.path, text.slice(0, 20));
      throw new Error('interrupted');
    });
    expect(() => updateReceipt(id, { note: 'Lunch' })).toThrow('interrupted');
    write.mockRestore();
    expect(listReceipts()).toMatchObject([{ id, tip: 8, note: '' }]);
  });

  it('clears unfinished saves and leftover photos at launch', async () => {
    await save();
    fs.mkdirSync(`${receipts}/unfinished`);
    fs.writeFileSync(`${receipts}/unfinished/photo.jpg`, 'photo');
    cleanUpReceipts();
    expect(fs.existsSync(`${receipts}/unfinished`)).toBe(false);
    expect(fs.existsSync(picked)).toBe(false);
    expect(listReceipts()).toHaveLength(1);
  });
});

describe('discarding the picked photo', () => {
  it('deletes it, and never anything outside the caches', async () => {
    const { id } = await save();
    discardPhoto(`file://${picked}`);
    discardPhoto(`file://${picked}`);
    discardPhoto(receiptPhoto(id)!);
    discardPhoto(`file://${root}/Caches/../Documents/receipts/${id}/photo.jpg`);
    expect(fs.existsSync(picked)).toBe(false);
    expect(receiptPhoto(id)).not.toBeNull();
  });
});

describe('receiptAmounts', () => {
  const receipt: SavedReceipt = { ...details, version: 1, id: 'a', counts: 'share', note: '' };

  it('uses the full total for one person', () => {
    expect(receiptAmounts(receipt)).toEqual({ total: 51.2, share: 51.2, counted: 51.2 });
    // Left for the formatter to round, which shows 50.12 like the calculator, not 50.13.
    expect(receiptAmounts({ ...receipt, bill: 42, tax: 0, tip: 8.1234 }).counted).toBeCloseTo(50.1234, 10);
  });

  it('rounds each share up, as on screen', () => {
    expect(receiptAmounts({ ...receipt, people: 3 })).toEqual({ total: 51.2, share: 17.07, counted: 17.07 });
    // From the exact tip: rounding it first would give 25.06.
    expect(receiptAmounts({ ...receipt, bill: 42, tax: 0, tip: 8.1234, people: 2 }).share).toBe(25.07);
  });

  it('can count the full total, and handles zero tax and tip', () => {
    expect(receiptAmounts({ ...receipt, people: 2, counts: 'total', tax: 0, tip: 0 })).toEqual({
      total: 40,
      share: 20,
      counted: 40,
    });
  });
});
