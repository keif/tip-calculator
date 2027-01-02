import { describe, expect, it } from '@jest/globals';
import { groupRows, parseAmounts, guessPlace, parseReceipt } from '../parseReceipt';

describe('parseAmounts', () => {
  it.each([
    ['Total $48.20', [48.2]],
    ['TOTAL USD 48.20', [48.2]],
    ['Total: $ 1,234.56', [1234.56]],
    ['Summe 1.234,56 €', [1234.56]],
    ['Gesamt 12,50', [12.5]],
    ['£7.05', [7.05]],
    ['2 Burger 12.00 24.00', [12.0, 24.0]],
  ])('reads %p', (row, expected) => {
    expect(parseAmounts(row)).toEqual(expected);
  });

  it.each([
    ['T0TAL 4B.2O', [48.2]], // O/B misread as letters inside a number
    ['Tax 3.S3', [3.53]],
    ['Total l2.50', [12.5]],
  ])('repairs common OCR misreads in %p', (row, expected) => {
    expect(parseAmounts(row)).toEqual(expected);
  });

  it.each([
    '12/05/2026 19:42',
    'Date 12.05.26',
    '(614) 555-0199',
    'Card XXXX1234',
    'Server: Bob  Table 12',
    'Qty 2',
    'BOSS',
    '',
  ])('finds no amount in %p', (row) => {
    expect(parseAmounts(row)).toEqual([]);
  });

  it('ignores negative amounts such as discounts', () => {
    expect(parseAmounts('Discount -5.00')).toEqual([]);
  });
});

describe('parseReceipt — picking the numbers', () => {
  it('reads subtotal, tax and total from a typical receipt', () => {
    const r = parseReceipt([
      'JOE\'S DINER',
      '2 Burger 24.00',
      '1 Fries 18.75',
      'Subtotal 42.75',
      'Sales Tax 8.25% 3.53',
      'Total 46.28',
    ]);
    expect(r).toEqual({
      bill: 42.75,
      tax: 3.53,
      total: 46.28,
      gratuity: null,
      candidates: [46.28, 42.75, 24.0, 18.75, 3.53],
    });
  });

  it('puts everything between subtotal and total into tax & fees', () => {
    const r = parseReceipt([
      'Subtotal 100.00',
      'Service Charge 18% 18.00',
      'Tax 8.25',
      'Total 126.25',
    ]);
    expect(r.bill).toBe(100);
    expect(r.tax).toBeCloseTo(26.25, 9);
    expect(r.gratuity).toBe(18);
  });

  it('flags a tip already printed on the merchant copy', () => {
    const r = parseReceipt([
      'Subtotal 40.00',
      'Tax 3.20',
      'Total 43.20',
      'Tip 8.00',
      'Total 51.20',
    ]);
    expect(r.total).toBe(51.2);
    expect(r.bill).toBe(40);
    expect(r.tax).toBeCloseTo(11.2, 9);
    expect(r.gratuity).toBe(8);
  });

  it('accepts sub-total spellings and OCR-mangled labels', () => {
    const r = parseReceipt(['SUB-TOTAL 20.00', 'TAX 1.60', 'T0TAL 21.60']);
    expect([r.bill, r.tax, r.total]).toEqual([20, 1.6, 21.6]);
  });

  it('prefers the receipt total over a suggested-tip table', () => {
    const r = parseReceipt([
      'Subtotal 42.75',
      'Tax 3.53',
      'Total 46.28',
      'Suggested Gratuity',
      '18% Tip 7.70 Total 53.98',
      '20% Tip 8.55 Total 54.83',
      '22% = $9.41',
    ]);
    expect([r.bill, r.tax, r.total, r.gratuity]).toEqual([42.75, 3.53, 46.28, null]);
    expect(r.candidates).not.toContain(54.83);
  });

  it('ignores a tip table even without a "suggested" header', () => {
    const r = parseReceipt(['Total 46.28', '20% Tip 9.26 Total 55.54']);
    expect(r.total).toBe(46.28);
  });

  it('ignores payment, change and a zero balance after payment', () => {
    const r = parseReceipt([
      'Total 48.20',
      'Cash 50.00',
      'Change 1.80',
      'Visa XXXX1234 48.20',
      'Balance Due 0.00',
    ]);
    expect(r.total).toBe(48.2);
    expect(r.bill).toBe(48.2);
    expect(r.candidates).toEqual([48.2]);
  });

  it('ignores savings lines that mention a total', () => {
    const r = parseReceipt(['Total Savings 5.00', 'Total 30.00']);
    expect(r.total).toBe(30);
  });

  it('reads amount due when there is no "total" label', () => {
    expect(parseReceipt(['Amount Due $61.10']).total).toBe(61.1);
  });

  it('reads a European receipt', () => {
    const r = parseReceipt(['Zwischensumme 1.000,00', 'MwSt 190,00', 'Total 1.190,00']);
    // Zwischensumme and MwSt aren't labels we know, so only the total is read.
    expect(r.total).toBe(1190);
    expect(r.bill).toBe(1190);
    expect(r.candidates).toEqual([1190, 1000, 190]);
  });
});

describe('parseReceipt — labels that mention tax or tips', () => {
  it('reads a total that says tax is included as the total', () => {
    const r = parseReceipt(['Subtotal 45.00', 'Total incl. VAT 54.00']);
    expect([r.bill, r.tax, r.total]).toEqual([45, 9, 54]);
  });

  it('reads "before tax" rows as the subtotal, not as tax', () => {
    expect(parseReceipt(['Subtotal (before tax) 40.00', 'Tax 3.20']).bill).toBe(40);
    expect(parseReceipt(['Total before tax 40.00', 'Tax 3.20'])).toMatchObject({
      bill: 40,
      tax: 3.2,
      total: null,
    });
  });

  it("doesn't count the taxable amount as tax", () => {
    const r = parseReceipt(['Taxable Sales 40.00', 'Tax 3.40', 'Total 43.40']);
    expect([r.bill, r.tax]).toEqual([40, 3.4]);
  });

  it('flags a charged tip printed with its percentage', () => {
    const r = parseReceipt(['Subtotal 100.00', 'Auto Tip 18% 18.00', 'Tax 8.25', 'Total 126.25']);
    expect(r.gratuity).toBe(18);
    expect(r.tax).toBeCloseTo(26.25, 9);
  });

  it('keeps a charged service fee in tax & fees when the total is missing', () => {
    const r = parseReceipt(['Subtotal 100.00', 'Service Charge 18.00', 'Tax 8.25']);
    expect(r).toMatchObject({ bill: 100, tax: 26.25, total: null, gratuity: 18 });
  });

  it.each([
    ['Total before tip 43.20', 43.2],
    ['Total incl. gratuity 126.25', 126.25],
  ])('reads %p as the total, not as a gratuity', (row, total) => {
    const r = parseReceipt(['Subtotal 40.00', 'Tax 3.20', row]);
    expect(r.total).toBe(total);
    expect(r.gratuity).toBeNull();
  });

  it("doesn't tip on a service charge when the subtotal is missing", () => {
    const r = parseReceipt(['Service Charge 18.00', 'Tax 8.25', 'Total 126.25']);
    expect(r.bill).toBeCloseTo(100, 9);
    expect(r.tax).toBeCloseTo(26.25, 9);
  });

  it('stays in a suggested-tip table across its column headings', () => {
    const r = parseReceipt([
      'Total 46.28',
      'Suggested Gratuity',
      'Percent Tip Amount',
      '18% Tip 7.70',
      '20% Tip 8.55',
    ]);
    expect(r.gratuity).toBeNull();
  });

  it('adds up a service charge and a gratuity charged on the same bill', () => {
    const r = parseReceipt(['Subtotal 100.00', 'Service Charge 10.00', 'Gratuity 18.00', 'Tax 8.25']);
    expect(r.gratuity).toBe(28);
    expect(r.tax).toBeCloseTo(36.25, 9);
  });

  it("doesn't read a menu item named for a cut of meat as a tip", () => {
    const r = parseReceipt(['Tri Tip 30.00', 'Salad 10.00', 'Tax 3.20', 'Total 43.20']);
    expect(r).toMatchObject({ bill: 40, tax: 3.2, gratuity: null });
  });

  it('keeps item rows whose names contain a payment word', () => {
    expect(parseReceipt(['Chicken Tenders 9.00', 'Total 12.00']).candidates).toEqual([12, 9]);
  });
});

describe('parseReceipt — missing or conflicting numbers', () => {
  it('uses the total as the bill when there is no subtotal or tax', () => {
    expect(parseReceipt(['Total 46.28'])).toMatchObject({ bill: 46.28, tax: null, total: 46.28 });
  });

  it('derives the subtotal from total − tax', () => {
    const r = parseReceipt(['Tax 3.53', 'Total 46.28']);
    expect(r.bill).toBeCloseTo(42.75, 9);
    expect(r.tax).toBe(3.53);
  });

  it('uses subtotal and tax when the total is missing', () => {
    const r = parseReceipt(['Subtotal 40.00', 'State Tax 2.00', 'City Tax 0.50']);
    expect(r).toMatchObject({ bill: 40, tax: 2.5, total: null });
  });

  it('prefers a "total tax" line over summing tax lines', () => {
    const r = parseReceipt(['Subtotal 40.00', 'State Tax 2.00', 'City Tax 0.50', 'Total Tax 2.50']);
    expect(r.tax).toBe(2.5);
  });

  it('drops a subtotal larger than the total as a misread', () => {
    const r = parseReceipt(['Subtotal 942.75', 'Total 46.28']);
    expect(r).toMatchObject({ bill: 46.28, tax: null, total: 46.28 });
  });

  it('picks nothing when no row is labelled, but offers the amounts', () => {
    const r = parseReceipt(['Burger 12.00', 'Fries 4.50', '16.50']);
    expect(r).toEqual({
      bill: null,
      tax: null,
      total: null,
      gratuity: null,
      candidates: [16.5, 12.0, 4.5],
    });
  });

  it('caps candidates at five, largest first, without duplicates', () => {
    const r = parseReceipt(['1.00', '2.00', '3.00', '4.00', '5.00', '6.00', '6.00', 'Total 7.00']);
    expect(r.candidates).toEqual([7, 6, 5, 4, 3]);
  });
});

describe('parseReceipt — junk input', () => {
  const EMPTY = { bill: null, tax: null, total: null, gratuity: null, candidates: [] };

  it.each([
    [[]],
    [['']],
    [['@@@ ~~~ ###', '|||| ////']],
    [['THANK YOU!', 'Visit us at example.com', '12/05/2026 19:42', '(614) 555-0199']],
    [['<script>alert(1)</script>', "'; DROP TABLE bills;--"]],
    [['Total', 'Subtotal', 'Tax']],
  ])('finds nothing in %p', (rows) => {
    expect(parseReceipt(rows)).toEqual(EMPTY);
  });
});

describe('groupRows', () => {
  const box = (text: string, x: number, y: number) => ({ text, x, y, width: 0.2, height: 0.02 });

  it('joins a label and its price read as separate boxes, left to right', () => {
    const rows = groupRows([
      box('46.28', 0.7, 0.505),
      box('Total', 0.1, 0.5),
      box('Subtotal', 0.1, 0.4),
      box('42.75', 0.7, 0.402),
    ]);
    expect(rows).toEqual(['Subtotal 42.75', 'Total 46.28']);
  });

  it('keeps rows that are a line apart separate', () => {
    expect(groupRows([box('Tax 3.53', 0.1, 0.45), box('Total 46.28', 0.1, 0.48)])).toEqual([
      'Tax 3.53',
      'Total 46.28',
    ]);
  });

  it('handles no boxes', () => {
    expect(groupRows([])).toEqual([]);
  });
});

describe('guessPlace', () => {
  it.each([
    [['BLUE DOOR CAFE', '123 Main St', 'Columbus, OH 43215'], 'BLUE DOOR CAFE'],
    [['*** Welcome to ***', "Jason's Tacos!", '(614) 555-0100'], "Jason's Tacos!"],
    [['123 Main Street', 'Café Zoë'], 'Café Zoë'],
    [['12/30/2026 7:15 PM', 'Table 12', 'Server: Sam', 'The 21 Room'], 'The 21 Room'],
    [['7-ELEVEN', 'Store 1234'], '7-ELEVEN'],
    [['=HYPERLINK("x")', 'Burger 9.00'], 'HYPERLINK("x")'],
  ])('reads %j as %s', (rows, place) => {
    expect(guessPlace(rows)).toBe(place);
  });

  it.each([
    [[]],
    [['', '   ', '***', '-----']],
    [['614-555-0100', 'www.example.com', '12.30.2026']],
    [['Burger 9.00', 'BLUE DOOR CAFE']],
    [['Guest Check', '#1042', '08:15', '99', '12', 'BLUE DOOR CAFE']],
  ])('leaves it blank for %j', (rows) => {
    expect(guessPlace(rows)).toBe('');
  });

  it('caps a very long line', () => {
    expect(guessPlace(['x'.repeat(500)])).toHaveLength(60);
  });
});
