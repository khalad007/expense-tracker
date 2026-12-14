import { View } from 'react-native';
import { Button, Card, SectionTitle } from '@/components/ui';
import { TransactionRow } from '@/features/transactions/components/TransactionRow';
import type { TransactionWithDetails } from '@/features/transactions/repository';

export function RecentTransactions({
  rows,
  onEdit,
  onSeeAll,
}: {
  rows: readonly TransactionWithDetails[];
  onEdit: (id: string) => void;
  onSeeAll: () => void;
}) {
  if (!rows.length) return null;
  return (
    <Card className="gap-2">
      <View className="flex-row flex-wrap items-center justify-between">
        <SectionTitle>Recent transactions</SectionTitle>
        <Button label="See all" variant="ghost" onPress={onSeeAll} />
      </View>
      {rows.map((item) => (
        <TransactionRow key={item.transaction.id} item={item} onEdit={onEdit} />
      ))}
    </Card>
  );
}
