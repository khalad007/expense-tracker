import { memo } from 'react';
import { View } from 'react-native';

import { Text } from '@/components/ui';
import { totalsByCurrency, type TransactionSection } from '@/features/transactions/grouping';
import { formatMoney } from '@/lib/money';

export const SectionHeader = memo(function SectionHeader({
  section,
}: {
  section: TransactionSection;
}) {
  return (
    <View className="flex-row flex-wrap items-center justify-between gap-2 bg-slate-50 px-1 pb-2 pt-4 dark:bg-slate-950">
      <Text accessibilityRole="header" variant="subtitle">
        {section.title}
      </Text>
      <View className="flex-row flex-wrap gap-2">
        {totalsByCurrency(section.data).map(({ currency, net }) => (
          <Text
            key={currency}
            className={
              net < 0
                ? 'font-semibold !text-red-700 dark:!text-red-300'
                : net > 0
                  ? 'font-semibold !text-green-700 dark:!text-green-300'
                  : 'font-semibold'
            }
          >
            {net > 0 ? '+' : ''}
            {formatMoney(net, currency)}
          </Text>
        ))}
      </View>
    </View>
  );
});
