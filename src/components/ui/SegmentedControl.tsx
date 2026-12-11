import { Pressable, View } from 'react-native';

import { Text } from '@/components/ui/Text';

const tones = {
  income: 'border-green-700 bg-green-100 dark:border-green-300 dark:bg-green-950',
  expense: 'border-red-700 bg-red-100 dark:border-red-300 dark:bg-red-950',
  primary: 'border-blue-700 bg-blue-100 dark:border-blue-300 dark:bg-blue-950',
};

type SegmentedControlProps<T extends string> = {
  options: readonly { value: T; label: string; tone?: keyof typeof tones }[];
  value: T;
  onChange: (value: T) => void;
  disabled?: boolean;
};

export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  disabled,
}: SegmentedControlProps<T>) {
  return (
    <View className="flex-row gap-2">
      {options.map((option) => {
        const checked = value === option.value;
        return (
          <Pressable
            key={option.value}
            accessibilityRole="radio"
            accessibilityState={{ checked, disabled }}
            disabled={disabled}
            onPress={() => onChange(option.value)}
            className={`min-h-12 flex-1 items-center justify-center rounded-xl border p-2 ${checked ? tones[option.tone ?? 'primary'] : 'border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-900'}`}
          >
            <Text>{option.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}
