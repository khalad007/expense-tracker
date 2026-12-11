import { router } from 'expo-router';
import { Pressable } from 'react-native';

import { EmptyState, FAB, Screen, Text } from '@/components/ui';
import { useTransactions } from '@/features/transactions/hooks';
import { formatMoney } from '@/lib/money';

// TEMP: replaced in Step 5
function RecentTransactions() {
  const transactions = useTransactions();
  if (transactions.isPending) return <Text>Loading transactions…</Text>;
  if (transactions.isError)
    return <Text accessibilityRole="alert">Could not load transactions.</Text>;
  if (!transactions.data.length)
    return (
      <EmptyState
        icon="list-outline"
        title="No transactions yet"
        description="Your income and expenses will appear here."
      />
    );

  return transactions.data.slice(0, 10).map(({ transaction, category, account }) => (
    <Pressable
      key={transaction.id}
      accessibilityRole="button"
      onPress={() => router.push({ pathname: '/add-transaction', params: { id: transaction.id } })}
    >
      <Text>
        {transaction.note || (transaction.type === 'income' ? 'Income' : 'Expense')} ·{' '}
        {category.name} ·{' '}
        {formatMoney(
          transaction.type === 'expense' ? -transaction.amount : transaction.amount,
          account.currency,
        )}
      </Text>
    </Pressable>
  ));
}

export default function Transactions() {
  return (
    <Screen
      scroll
      edges={['left', 'right']}
      overlay={
        <FAB icon="add" label="Add transaction" onPress={() => router.push('/add-transaction')} />
      }
    >
      <Text variant="title" accessibilityRole="header">
        Transactions
      </Text>
      <RecentTransactions />
    </Screen>
  );
}
