import { Platform } from 'react-native';
import { create } from 'zustand';
import { getCalendars, getLocales, Weekday } from 'expo-localization';
import { localeDefaults, type Settings } from '@/features/settings/settings';
import { getAll } from '@/features/settings/repository';

const locale = getLocales()[0];
// Web exposes Intl's ISO weekday, while native uses Expo's Weekday enum.
const first = getCalendars()[0]?.firstWeekday;
const defaults = localeDefaults(
  locale?.currencyCode,
  Platform.OS === 'web' ? first === 7 : first === Weekday.SUNDAY,
  locale?.languageTag,
);
export const useSettingsStore = create<Settings>(() => defaults);
export async function hydrateSettings() {
  useSettingsStore.setState(await getAll(defaults));
}
