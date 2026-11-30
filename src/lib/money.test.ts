import { formatMoney, fromMinorUnits, toMinorUnits } from '@/lib/money';

describe('money in cents', () => {
  test.each([
    [0.1 + 0.2, 30],
    [19.99, 1999],
    [0, 0],
    [1.005, 101],
    [10.075, 1008],
    [-1.005, -101],
    [0.0049, 0],
    [1e-7, 0],
  ])('converts %s to %s cents', (value, expected) => {
    expect(toMinorUnits(value)).toBe(expected);
  });

  test('converts integer cents back to major units', () => {
    expect(fromMinorUnits(1999)).toBe(19.99);
    expect(fromMinorUnits(-30)).toBe(-0.3);
    expect(fromMinorUnits(0)).toBe(0);
  });

  test('formats the currency using the device locale', () => {
    const expected = new Intl.NumberFormat(undefined, { style: 'currency', currency: 'USD' });
    expect(formatMoney(1999, 'USD')).toBe(expected.format(19.99));
    expect(formatMoney(0, 'USD')).toBe(expected.format(0));
  });

  test('rejects non-finite, fractional-cent, or unsafe inputs where appropriate', () => {
    expect(() => toMinorUnits(Infinity)).toThrow(RangeError);
    expect(() => toMinorUnits(Number.MAX_SAFE_INTEGER)).toThrow(RangeError);
    expect(() => fromMinorUnits(1.5)).toThrow(RangeError);
    expect(() => formatMoney(Number.NaN, 'USD')).toThrow(RangeError);
  });
});
