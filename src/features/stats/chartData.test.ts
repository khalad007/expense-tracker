import {
  bucketDailyTotals,
  fillMonthlyGaps,
  formatCompactNumber,
  groupSmallSlices,
  sliceAtFraction,
  type CategorySlice,
} from '@/features/stats/chartData';
import { endOfDay, getDateRangeForPreset } from '@/lib/dates';

const date = (month: number, day = 1) => new Date(2026, month, day);
const slice = (id: string, total: bigint): CategorySlice => ({
  categoryId: id,
  name: id,
  icon: 'cash-outline',
  color: '#123abc',
  total,
  percentage: 0,
});

test('groups below 3%, preserves a single category, and handles zero', () => {
  expect(
    groupSmallSlices([slice('a', 97n), slice('b', 2n), slice('c', 1n)]).map(
      ({ name, total, percentage }) => [name, total, percentage],
    ),
  ).toEqual([
    ['a', 97n, 97],
    ['Other', 3n, 3],
  ]);
  expect(groupSmallSlices([slice('a', 3n)])[0].percentage).toBe(100);
  expect(groupSmallSlices([slice('a', 0n)])).toEqual([]);
});

test('caps the donut at eight slices including Other', () => {
  const result = groupSmallSlices(Array.from({ length: 10 }, (_, i) => slice(String(i), 10n)));
  expect(result).toHaveLength(8);
  expect(result[7]).toMatchObject({ name: 'Other', total: 30n, percentage: 30 });
});

test('resolves a ring position to the same slice order as the legend', () => {
  const rows = [slice('a', 75n), slice('b', 25n)];
  expect(sliceAtFraction(rows, 0.25)?.categoryId).toBe('a');
  expect(sliceAtFraction(rows, 0.85)?.categoryId).toBe('b');
  expect(sliceAtFraction([], 0)?.categoryId).toBeUndefined();
});

test('fills intermediate months across a calendar year, including empty data', () => {
  const range = { dateFrom: +date(11), dateTo: +endOfDay(new Date(2027, 1, 12)) };
  const feb = +new Date(2027, 1, 1);
  expect(fillMonthlyGaps([{ month: feb, income: 7n, expense: 2n }], range)).toEqual([
    { month: +date(11), income: 0n, expense: 0n },
    { month: +date(12), income: 0n, expense: 0n },
    { month: feb, income: 7n, expense: 2n },
  ]);
  expect(
    fillMonthlyGaps([], range).every(({ income, expense }) => income === 0n && expense === 0n),
  ).toBe(true);
});

test('fills daily gaps and uses weekly totals beyond 90 days', () => {
  const items = [
    { day: +date(0), total: 10n },
    { day: +date(0, 5), total: 15n },
  ];
  const short = { dateFrom: +date(0), dateTo: +endOfDay(date(0, 5)) };
  expect(bucketDailyTotals(items, short).points.map(({ total }) => total)).toEqual([
    10n,
    0n,
    0n,
    0n,
    15n,
  ]);
  expect(bucketDailyTotals([], short).points.every(({ total }) => total === 0n)).toBe(true);
  const long = bucketDailyTotals(items, { ...short, dateTo: +endOfDay(date(3, 10)) });
  expect(long.bucketSize).toBe(7);
  expect(long.points[0].total).toBe(25n);
  expect(long.points.length).toBeLessThan(90);
});

test.each([
  [999, '999'],
  [1000, '1K'],
  [1500, '1.5K'],
  [1000000, '1M'],
  [-1500, '-1.5K'],
  [0, '0'],
])('formats axis value %s', (value, label) => {
  expect(formatCompactNumber(value)).toBe(label);
});

test('new presets use local month and year boundaries', () => {
  const now = new Date(2027, 0, 15, 12);
  expect(getDateRangeForPreset('3months', now)).toEqual({
    dateFrom: +date(10),
    dateTo: +endOfDay(new Date(2027, 0, 31)),
  });
  expect(getDateRangeForPreset('6months', now)).toEqual({
    dateFrom: +date(7),
    dateTo: +endOfDay(new Date(2027, 0, 31)),
  });
  expect(getDateRangeForPreset('year', now)).toEqual({
    dateFrom: +new Date(2027, 0, 1),
    dateTo: +endOfDay(now),
  });
});
