import { z } from 'zod';
import { CURRENCIES } from '@/features/accounts/schema';

export const settingsSchema = z.strictObject({
  themeMode: z.enum(['system', 'light', 'dark']),
  defaultCurrency: z.enum(CURRENCIES),
  defaultAccountId: z.string().trim().min(1).max(128).nullable(),
  firstDayOfWeek: z.enum(['monday', 'sunday']),
  dateFormat: z.enum(['DMY', 'MDY', 'YMD']),
});
export type Settings = z.infer<typeof settingsSchema>;
export type SettingKey = keyof Settings;
export function localeDefaults(
  currency?: string | null,
  sunday = false,
  locale?: string,
): Settings {
  const order = new Intl.DateTimeFormat(locale, {
    day: 'numeric',
    month: 'numeric',
    year: 'numeric',
  })
    .formatToParts(new Date(2020, 10, 23))
    .find((p) => ['month', 'day', 'year'].includes(p.type))?.type;
  return {
    themeMode: 'system',
    defaultCurrency: settingsSchema.shape.defaultCurrency.safeParse(currency).data ?? 'USD',
    defaultAccountId: null,
    firstDayOfWeek: sunday ? 'sunday' : 'monday',
    dateFormat: order === 'year' ? 'YMD' : order === 'month' ? 'MDY' : 'DMY',
  };
}
export function parseSettings(
  stored: Record<string, unknown>,
  defaults: Settings,
  accountIds: ReadonlySet<string>,
): Settings {
  const id = settingsSchema.shape.defaultAccountId.safeParse(stored.defaultAccountId).data;
  return {
    themeMode:
      settingsSchema.shape.themeMode.safeParse(stored.themeMode).data ?? defaults.themeMode,
    defaultCurrency:
      settingsSchema.shape.defaultCurrency.safeParse(stored.defaultCurrency).data ??
      defaults.defaultCurrency,
    firstDayOfWeek:
      settingsSchema.shape.firstDayOfWeek.safeParse(stored.firstDayOfWeek).data ??
      defaults.firstDayOfWeek,
    dateFormat:
      settingsSchema.shape.dateFormat.safeParse(stored.dateFormat).data ?? defaults.dateFormat,
    defaultAccountId: id && accountIds.has(id) ? id : null,
  };
}
