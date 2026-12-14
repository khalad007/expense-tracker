import Ionicons from '@expo/vector-icons/Ionicons';
import { Pressable, View } from 'react-native';
import { Text } from '@/components/ui';
import { formatMoney } from '@/lib/money';
import type { CategorySlice } from '@/features/stats/chartData';

export function CategoryLegend({
  slices,
  currency,
  selected,
  onSelect,
}: {
  slices: readonly CategorySlice[];
  currency: string;
  selected?: string;
  onSelect: (id: string) => void;
}) {
  return (
    <View className="gap-1">
      {slices.map((row) => (
        <Pressable
          key={row.categoryId}
          accessibilityRole="button"
          accessibilityState={{ selected: selected === row.categoryId }}
          onPress={() => onSelect(row.categoryId)}
          className={`min-h-11 flex-row items-center gap-2 rounded-lg px-2 py-1 ${selected === row.categoryId ? 'bg-slate-100 dark:bg-slate-800' : ''}`}
        >
          <View
            className="h-8 w-8 items-center justify-center rounded-full"
            style={{ backgroundColor: row.color }}
          >
            <Ionicons name={row.icon} size={17} color="white" />
          </View>
          <Text className="min-w-0 flex-1" numberOfLines={1}>
            {row.name}
          </Text>
          <View className="max-w-[55%] items-end">
            <Text className="font-semibold">{formatMoney(row.total, currency)}</Text>
            <Text variant="caption">{row.percentage}%</Text>
          </View>
        </Pressable>
      ))}
    </View>
  );
}
