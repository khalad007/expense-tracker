import { router } from 'expo-router';
import { EmptyState, FAB, Screen, Text } from '@/components/ui';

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
      <EmptyState
        icon="list-outline"
        title="No transactions yet"
        description="Your income and expenses will appear here."
      />
    </Screen>
  );
}
