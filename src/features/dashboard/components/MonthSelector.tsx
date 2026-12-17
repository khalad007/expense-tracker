import { useSettingsStore } from '@/store/settingsStore';
import { formatMonth } from '@/lib/dates';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Pressable, View } from 'react-native';
import { Text } from '@/components/ui';
import { useTheme } from '@/hooks/useTheme';

export function MonthSelector({
  month,
  current,
  onPrevious,
  onNext,
  onToday,
}: {
  month: Date;
  current: boolean;
  onPrevious: () => void;
  onNext: () => void;
  onToday: () => void;
}) {
  const format = useSettingsStore((s) => s.dateFormat);
  const { colors } = useTheme();
  return (
    <View className="gap-1">
      <View className="flex-row items-center self-start rounded-2xl border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-900">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Previous month"
          onPress={onPrevious}
          className="h-11 w-11 items-center justify-center"
        >
          <Ionicons name="chevron-back" color={colors.primary} size={20} />
        </Pressable>
        <Text className="min-w-32 text-center font-semibold" accessibilityLiveRegion="polite">
          {formatMonth(month, format)}
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Next month"
          disabled={current}
          onPress={onNext}
          className="h-11 w-11 items-center justify-center disabled:opacity-40"
        >
          <Ionicons
            name="chevron-forward"
            color={current ? colors.mutedText : colors.primary}
            size={20}
          />
        </Pressable>
      </View>
      {!current && (
        <Pressable
          accessibilityRole="button"
          onPress={onToday}
          className="min-h-11 justify-center self-start px-2"
        >
          <Text className="font-semibold !text-blue-700 dark:!text-blue-300">Today</Text>
        </Pressable>
      )}
    </View>
  );
}
