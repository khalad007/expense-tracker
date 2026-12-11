import { Pressable } from 'react-native';

import { Text } from '@/components/ui/Text';

type FilterChipProps = { label: string; selected?: boolean; count?: number; onPress: () => void };

export function FilterChip({ label, selected = false, count = 0, onPress }: FilterChipProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={count > 0 ? `${label} (${count})` : label}
      accessibilityState={{ selected }}
      onPress={onPress}
      className={`min-h-11 shrink-0 flex-row items-center justify-center gap-2 rounded-full border px-3 py-2 ${
        selected
          ? 'border-blue-600 bg-blue-100 dark:border-blue-300 dark:bg-blue-950'
          : 'border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-900'
      }`}
    >
      <Text className="font-medium">{label}</Text>
      {count > 0 && (
        <Text
          variant="caption"
          className="min-w-5 overflow-hidden rounded-full bg-blue-100 px-1 text-center font-semibold !text-blue-800 dark:bg-blue-950 dark:!text-blue-200"
        >
          {count}
        </Text>
      )}
    </Pressable>
  );
}
