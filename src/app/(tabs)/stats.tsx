import { EmptyState, Screen, Text } from '@/components/ui';

export default function Stats() {
  return (
    <Screen scroll edges={['left', 'right']}>
      <Text variant="title" accessibilityRole="header">
        Stats
      </Text>
      <EmptyState
        icon="pie-chart-outline"
        title="No stats yet"
        description="Your spending summaries will appear here."
      />
    </Screen>
  );
}
