import { EmptyState, Screen, Text } from '@/components/ui';

export default function Settings() {
  return (
    <Screen scroll edges={['left', 'right']}>
      <Text variant="title" accessibilityRole="header">
        Settings
      </Text>
      <EmptyState
        icon="settings-outline"
        title="No settings yet"
        description="App preferences will appear here."
      />
    </Screen>
  );
}
