import { useSettingsStore } from '@/store/settingsStore';
import { useColorScheme } from 'react-native';
import { palettes } from '@/constants/theme';
export function useTheme() {
  const mode = useSettingsStore((s) => s.themeMode);
  const system = useColorScheme();
  const isDark = (mode === 'system' ? system : mode) === 'dark';
  return { isDark, colors: palettes[isDark ? 'dark' : 'light'] };
}
