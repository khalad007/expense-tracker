export type DatePreset =
  'all' | 'today' | 'week' | 'month' | 'lastMonth' | '3months' | '6months' | 'year';

export type DateRange = { dateFrom: number; dateTo: number };

function localDay(date: Date, offset = 0) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + offset);
}

export const startOfDay = (date: Date) => localDay(date);
export const endOfDay = (date: Date) => new Date(localDay(date, 1).getTime() - 1);
export const startOfMonth = (date: Date) => new Date(date.getFullYear(), date.getMonth(), 1);
export const endOfMonth = (date: Date) =>
  new Date(new Date(date.getFullYear(), date.getMonth() + 1, 1).getTime() - 1);

export function getDateRangeForPreset(
  preset: DatePreset,
  now = new Date(),
): { dateFrom?: number; dateTo?: number } {
  switch (preset) {
    case 'all':
      return {};
    case 'today':
      return { dateFrom: startOfDay(now).getTime(), dateTo: endOfDay(now).getTime() };
    case 'week': {
      const daysSinceMonday = (now.getDay() + 6) % 7;
      return {
        dateFrom: localDay(now, -daysSinceMonday).getTime(),
        dateTo: localDay(now, 7 - daysSinceMonday).getTime() - 1,
      };
    }
    case 'month':
      return { dateFrom: startOfMonth(now).getTime(), dateTo: endOfMonth(now).getTime() };
    case 'lastMonth': {
      const previousMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      return { dateFrom: previousMonth.getTime(), dateTo: startOfMonth(now).getTime() - 1 };
    }
    case '3months':
    case '6months':
      return {
        dateFrom: new Date(
          now.getFullYear(),
          now.getMonth() - (preset === '3months' ? 2 : 5),
          1,
        ).getTime(),
        dateTo: endOfMonth(now).getTime(),
      };
    case 'year':
      return {
        dateFrom: new Date(now.getFullYear(), 0, 1).getTime(),
        dateTo: endOfDay(now).getTime(),
      };
  }
}

export function localDatePeriods({ dateFrom, dateTo }: DateRange, unit: 'day' | 'month') {
  const start = unit === 'day' ? startOfDay : startOfMonth;
  const end = unit === 'day' ? endOfDay : endOfMonth;
  const periods: { key: number; first: number; last: number }[] = [];
  if (dateFrom > dateTo || !Number.isFinite(dateFrom) || !Number.isFinite(dateTo)) return periods;
  for (let date = start(new Date(dateFrom)); date.getTime() <= dateTo;) {
    const key = date.getTime();
    const boundary = end(date).getTime();
    if (!Number.isFinite(boundary) || boundary < key) break;
    periods.push({ key, first: Math.max(key, dateFrom), last: Math.min(boundary, dateTo) });
    date = new Date(boundary + 1);
  }
  return periods;
}

const olderDate = new Intl.DateTimeFormat('en-GB', {
  weekday: 'short',
  day: 'numeric',
  month: 'short',
  year: 'numeric',
});

export function formatSectionTitle(date: Date, now = new Date()): string {
  const day = startOfDay(date).getTime();
  if (day === startOfDay(now).getTime()) return 'Today';
  if (day === localDay(now, -1).getTime()) return 'Yesterday';
  return olderDate.format(date);
}
