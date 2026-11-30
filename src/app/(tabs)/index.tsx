import { router } from 'expo-router';
import { Card, EmptyState, FAB, Screen, Text } from '@/components/ui';
import { useAccounts } from '@/features/accounts/hooks';
import { useCategories } from '@/features/categories/hooks';

// TEMP: remove in Step 7
function DatabaseCheck() {
  const accounts = useAccounts();
  const categories = useCategories();

  if (accounts.isError || categories.isError) {
    return <Text variant="caption">Database check failed.</Text>;
  }
  if (!accounts.data || !categories.data) return null;
  const accountCount = accounts.data.length;

  return (
    <Text variant="caption">
      DB OK · {categories.data.length} categories · {accountCount}{' '}
      {accountCount === 1 ? 'account' : 'accounts'}
    </Text>
  );
}

export default function Home() {
  return (
    <Screen
      scroll
      edges={['left', 'right']}
      overlay={
        <FAB icon="add" label="Add transaction" onPress={() => router.push('/add-transaction')} />
      }
    >
      <Text variant="title" accessibilityRole="header">
        Expense Tracker
      </Text>
      <Card>
        <Text variant="subtitle">Total Balance: $0.00</Text>
      </Card>
      <DatabaseCheck />
      <EmptyState
        icon="wallet-outline"
        title="No recent activity"
        description="Your latest transactions will appear here."
      />
    </Screen>
  );
}
