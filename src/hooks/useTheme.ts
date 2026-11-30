import { useColorScheme } from 'react-native';
import { palettes } from '@/constants/theme';
export function useTheme() {
  const isDark = useColorScheme() === 'dark';
  return { isDark, colors: palettes[isDark ? 'dark' : 'light'] };
}
