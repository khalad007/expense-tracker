import { PieChart } from 'react-native-gifted-charts';
import { Platform, Pressable, View, useWindowDimensions } from 'react-native';
import { Text } from '@/components/ui';
import { useTheme } from '@/hooks/useTheme';
import { formatMoney } from '@/lib/money';
import { sliceAtFraction, type CategorySlice } from '@/features/stats/chartData';
import { chartPointer } from '@/features/stats/components/chartPointer';

export function CategoryDonut({
  slices,
  currency,
  total,
  selected,
  onSelect,
}: {
  slices: readonly CategorySlice[];
  currency: string;
  total: bigint;
  selected?: string;
  onSelect: (id: string) => void;
}) {
  const { colors } = useTheme();
  const { width } = useWindowDimensions();
  const radius = Math.max(60, Math.min(108, (width - 106) / 2));
  const active = slices.find((row) => row.categoryId === selected);
  const web = Platform.OS === 'web';
  if (!slices.length) return null;
  return (
    <View
      className="min-h-48 items-center justify-center py-2"
      accessibilityLabel="Category donut chart"
    >
      <View style={{ width: radius * 2, height: radius * 2 }}>
        <PieChart
          donut
          radius={radius}
          innerRadius={radius * 0.7}
          extraRadius={0}
          paddingHorizontal={0}
          paddingVertical={0}
          innerCircleColor={colors.surface}
          data={slices.map((row) => ({
            value: Number(row.total),
            color: row.color,
            strokeColor: selected && selected !== row.categoryId ? colors.surface : colors.text,
            strokeWidth: selected === row.categoryId ? 2 : 0,
            onPress: web ? undefined : () => onSelect(row.categoryId),
          }))}
          centerLabelComponent={() => (
            <View className="items-center px-2" style={{ maxWidth: radius * 1.3 }}>
              <Text variant="caption" numberOfLines={1}>
                {active?.name ?? 'Total'}
              </Text>
              <Text className="text-center font-bold" adjustsFontSizeToFit numberOfLines={1}>
                {formatMoney(active?.total ?? total, currency)}
              </Text>
            </View>
          )}
        />
        {web && (
          <Pressable
            accessibilityLabel="Explore category slices"
            style={{ position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 }}
            onPress={(event) => {
              const position = chartPointer(event);
              const x = position.x - radius;
              const y = position.y - radius;
              const distance = Math.hypot(x, y);
              if (distance < radius * 0.7 || distance > radius) return;
              const fraction = (Math.atan2(x, -y) / (2 * Math.PI) + 1) % 1;
              const slice = sliceAtFraction(slices, fraction);
              if (slice) onSelect(slice.categoryId);
            }}
          />
        )}
      </View>
    </View>
  );
}
