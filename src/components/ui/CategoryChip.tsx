import Ionicons from '@expo/vector-icons/Ionicons';
import type { ComponentProps } from 'react';
import { Pressable } from 'react-native';

import { Text } from '@/components/ui/Text';

type CategoryChipProps = {
  label: string;
  icon: ComponentProps<typeof Ionicons>['name'];
  color: string;
  selected: boolean;
  onPress: () => void;
  disabled?: boolean;
};

export function CategoryChip({
  label,
  icon,
  color,
  selected,
  onPress,
  disabled,
}: CategoryChipProps) {
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ checked: selected, disabled }}
      onPress={onPress}
      disabled={disabled}
      className={`min-h-11 max-w-full flex-row items-center gap-2 rounded-full border px-3 py-2 ${selected ? 'border-blue-700 bg-blue-50 dark:border-blue-300 dark:bg-blue-950' : 'border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-900'}`}
    >
      <Ionicons name={icon} color={color} size={20} />
      <Text className="shrink">{label}</Text>
    </Pressable>
  );
}
