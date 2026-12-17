import { useSettingsStore } from '@/store/settingsStore';
import { formatDate } from '@/lib/dates';
import { Card, ListItem, SectionTitle, Text } from '@/components/ui';
import { ItemIcon } from '@/features/management/ManagementUI';
import { formatMoney } from '@/lib/money';
import { useTheme } from '@/hooks/useTheme';

export function BiggestExpenseCard({
  expense,
  currency,
  onOpen,
}: {
  expense: { id: string; category: string; date: number; amount: bigint } | null;
  currency: string;
  onOpen: (id: string) => void;
}) {
  const format = useSettingsStore((s) => s.dateFormat);
  const { colors } = useTheme();
  return (
    <Card className="gap-2" accessibilityLabel="Biggest expense details">
      <SectionTitle>Biggest expense</SectionTitle>
      {expense ? (
        <ListItem
          icon={<ItemIcon icon="arrow-up" color={colors.expense} />}
          title={expense.category}
          subtitle={formatDate(new Date(expense.date), format)}
          right={
            <Text style={{ color: colors.expense }}>{formatMoney(expense.amount, currency)}</Text>
          }
          onPress={() => onOpen(expense.id)}
        />
      ) : (
        <Text variant="muted">No expenses in this range.</Text>
      )}
    </Card>
  );
}
