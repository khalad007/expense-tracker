import Ionicons from '@expo/vector-icons/Ionicons';
import type { ComponentProps } from 'react';
import { Pressable } from 'react-native';
import { useTheme } from '@/hooks/useTheme';

type FABProps = {
  icon: ComponentProps<typeof Ionicons>['name'];
  label: string;
  onPress: () => void;
};

export function FAB({ icon, label, onPress }: FABProps) {
  const { colors, isDark } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      className="absolute bottom-5 right-5 h-14 w-14 items-center justify-center rounded-full bg-blue-700 active:opacity-80 dark:bg-blue-300"
    >
      <Ionicons name={icon} size={26} color={isDark ? colors.background : colors.surface} />
    </Pressable>
  );
}
