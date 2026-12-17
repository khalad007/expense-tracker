import { endOfDay, formatSectionTitle, getDateRangeForPreset, startOfDay } from '@/lib/dates';

const january = new Date(2027, 0, 15, 12);

test('today and the current month use inclusive local calendar boundaries', () => {
  expect(getDateRangeForPreset('today', january)).toEqual({
    dateFrom: new Date(2027, 0, 15).getTime(),
    dateTo: new Date(2027, 0, 16).getTime() - 1,
  });
  expect(getDateRangeForPreset('month', january)).toEqual({
    dateFrom: new Date(2027, 0, 1).getTime(),
    dateTo: new Date(2027, 1, 1).getTime() - 1,
  });
  expect(getDateRangeForPreset('all', january)).toEqual({});
});

test('last month rolls back from January into the previous year', () => {
  expect(getDateRangeForPreset('lastMonth', january)).toEqual({
    dateFrom: new Date(2026, 11, 1).getTime(),
    dateTo: new Date(2027, 0, 1).getTime() - 1,
  });
});

test('week boundaries use local Monday and the next Monday across a DST transition', () => {
  const sunday = new Date(2026, 2, 8, 12);
  expect(getDateRangeForPreset('week', sunday, 'monday')).toEqual({
    dateFrom: new Date(2026, 2, 2).getTime(),
    dateTo: new Date(2026, 2, 9).getTime() - 1,
  });
  expect(getDateRangeForPreset('week', sunday, 'sunday')).toEqual({
    dateFrom: new Date(2026, 2, 8).getTime(),
    dateTo: new Date(2026, 2, 15).getTime() - 1,
  });
  expect(startOfDay(sunday)).toEqual(new Date(2026, 2, 8));
  expect(endOfDay(sunday).getTime()).toBe(new Date(2026, 2, 9).getTime() - 1);
});

test('section titles distinguish today, yesterday, and older days', () => {
  expect(formatSectionTitle(new Date(2027, 0, 15, 23), january)).toBe('Today');
  expect(formatSectionTitle(new Date(2027, 0, 14, 18), january)).toBe('Yesterday');
  expect(formatSectionTitle(new Date(2026, 11, 8), january)).toBe('Tue, 8 Dec 2026');
});
