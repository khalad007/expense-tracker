import { useSettingsStore } from '@/store/settingsStore';
import { formatDate } from '@/lib/dates';
import { useState } from 'react';
import { Platform, Pressable, View, useWindowDimensions } from 'react-native';
import { LineChart } from 'react-native-gifted-charts';
import { Card, SectionTitle, Text } from '@/components/ui';
import { formatCompactNumber, formatMoney } from '@/lib/money';
import type { TrendPoint } from '@/features/stats/chartData';
import { chartPointer } from '@/features/stats/components/chartPointer';
import { useTheme } from '@/hooks/useTheme';
import type { TransactionType } from '@/db/schema';

export function TrendLineChart({
  points,
  bucketSize,
  currency,
  type,
}: {
  points: readonly TrendPoint[];
  bucketSize: number;
  currency: string;
  type: TransactionType;
}) {
  const [active, setActive] = useState<number>();
  const format = useSettingsStore((s) => s.dateFormat);
  const { colors } = useTheme();
  const { width } = useWindowDimensions();
  const plot = Math.max(110, Math.min(640, width - 128));
  const tint = type === 'income' ? colors.income : colors.expense;
  const labelEvery = Math.max(1, Math.ceil(points.length / 4));
  const web = Platform.OS === 'web';
  const initialSpacing = points.length === 1 ? plot / 2 : 12;
  const spacing = (plot - 24) / Math.max(1, points.length - 1);
  const selected =
    points.find((point) => point.day === active) ?? (points.length === 1 ? points[0] : undefined);
  if (!points.length) return null;
  return (
    <Card className="gap-3">
      <SectionTitle>{type === 'income' ? 'Income trend' : 'Spending trend'}</SectionTitle>
      <Text variant="caption">
        {bucketSize === 1 ? 'Daily totals' : `${bucketSize}-day totals`}
      </Text>
      <View accessibilityLabel="Trend line chart">
        <LineChart
          width={plot}
          height={144}
          color={tint}
          dataPointsColor={tint}
          data={points.map(({ day, total }, index) => ({
            value: Number(total) / 100,
            label:
              index % labelEvery === 0
                ? formatDate(new Date(day), format).replace(/\d{4}\/|\/\d{4}/, '')
                : '',
            onPress: web ? undefined : () => setActive(day),
          }))}
          focusEnabled={!web}
          initialSpacing={initialSpacing}
          spacing={spacing}
          endSpacing={12}
          disableScroll
          dataPointsRadius={points.length === 1 ? 5 : 2}
          xAxisColor={colors.border}
          yAxisThickness={0}
          rulesColor={colors.border}
          yAxisLabelWidth={39}
          xAxisLabelTextStyle={{ color: colors.mutedText, fontSize: 10 }}
          yAxisTextStyle={{ color: colors.mutedText, fontSize: 10 }}
          formatYLabel={(label) => formatCompactNumber(Number(label))}
          maxValue={points.some(({ total }) => total > 0n) ? undefined : 1}
        />
        {web && (
          <Pressable
            accessibilityLabel="Explore trend values"
            style={{ position: 'absolute', top: 0, left: 39, width: plot, height: 144 }}
            onPress={(event) => {
              const index = Math.round((chartPointer(event).x - initialSpacing) / spacing);
              setActive(points[Math.max(0, Math.min(points.length - 1, index))]?.day);
            }}
          />
        )}
      </View>
      {selected && (
        <Text variant="caption">
          {formatDate(new Date(selected.day), format)} · {formatMoney(selected.total, currency)}
        </Text>
      )}
    </Card>
  );
}
