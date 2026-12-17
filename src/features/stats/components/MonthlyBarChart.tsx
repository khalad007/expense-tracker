import { useSettingsStore } from '@/store/settingsStore';
import { formatMonth } from '@/lib/dates';
import { useState } from 'react';
import { View, useWindowDimensions } from 'react-native';
import { BarChart, type barDataItem } from 'react-native-gifted-charts';
import { Card, SectionTitle, Text } from '@/components/ui';
import { formatCompactNumber, formatMoney } from '@/lib/money';
import type { MonthlyPoint } from '@/features/stats/chartData';
import { useTheme } from '@/hooks/useTheme';

const shortMonth = new Intl.DateTimeFormat(undefined, { month: 'short' });

export function MonthlyBarChart({
  months,
  currency,
}: {
  months: readonly MonthlyPoint[];
  currency: string;
}) {
  const format = useSettingsStore((s) => s.dateFormat);
  const { colors } = useTheme();
  const [active, setActive] = useState<number>();
  const { width } = useWindowDimensions();
  const plot = Math.max(110, Math.min(640, width - 128));
  const slot = plot / Math.max(1, Math.min(6, months.length));
  const barWidth = Math.min(21, slot * 0.28);
  const gap = Math.max(3, slot - 2 * barWidth - 4);
  const selected = months.find((month) => month.month === active);
  const data: barDataItem[] = months.flatMap((month) => [
    {
      value: Number(month.income) / 100,
      label: shortMonth.format(month.month),
      frontColor: colors.income,
      spacing: 4,
      onPress: () => setActive(month.month),
    },
    {
      value: Number(month.expense) / 100,
      frontColor: colors.expense,
      spacing: gap,
      onPress: () => setActive(month.month),
    },
  ]);
  if (!months.length) return null;
  return (
    <Card className="gap-3">
      <SectionTitle>Income vs expense</SectionTitle>
      <View className="flex-row gap-4">
        <Text variant="caption" style={{ color: colors.income }}>
          Income
        </Text>
        <Text variant="caption" style={{ color: colors.expense }}>
          Expense
        </Text>
      </View>
      <View accessibilityLabel="Monthly grouped bar chart">
        <BarChart
          width={plot}
          height={144}
          data={data}
          barWidth={barWidth}
          initialSpacing={4}
          disableScroll={months.length <= 6}
          xAxisColor={colors.border}
          yAxisThickness={0}
          rulesColor={colors.border}
          isAnimated={false}
          yAxisLabelWidth={39}
          xAxisLabelTextStyle={{ color: colors.mutedText, fontSize: 10 }}
          yAxisTextStyle={{ color: colors.mutedText, fontSize: 10 }}
          formatYLabel={(label) => formatCompactNumber(Number(label))}
          maxValue={data.some(({ value }) => (value ?? 0) > 0) ? undefined : 1}
        />
      </View>
      {selected && (
        <Text variant="caption">
          {formatMonth(selected.month, format)} · Income {formatMoney(selected.income, currency)} ·
          Expense {formatMoney(selected.expense, currency)}
        </Text>
      )}
    </Card>
  );
}
