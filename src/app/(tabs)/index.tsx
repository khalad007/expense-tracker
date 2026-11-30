import { router } from 'expo-router';
import { Card, EmptyState, FAB, Screen, Text } from '@/components/ui';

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
      <EmptyState
        icon="wallet-outline"
        title="No recent activity"
        description="Your latest transactions will appear here."
      />
    </Screen>
  );
}
