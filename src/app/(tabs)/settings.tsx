import { Preferences } from '@/features/settings/Preferences';
import { DataSettings } from '@/features/data/DataSettings';
import { router } from 'expo-router';
import { Card, ListItem, Screen, SectionTitle, Text } from '@/components/ui';
import { ItemIcon } from '@/features/management/ManagementUI';

export default function Settings() {
  return (
    <Screen scroll edges={['left', 'right']}>
      <Text variant="title" accessibilityRole="header">
        Settings
      </Text>
      <Preferences />
      <SectionTitle>Manage</SectionTitle>
      <Card>
        <ListItem
          icon={<ItemIcon icon="pricetags-outline" />}
          title="Categories"
          onPress={() => router.push('/manage/categories')}
        />
        <ListItem
          icon={<ItemIcon icon="wallet-outline" />}
          title="Accounts"
          onPress={() => router.push('/manage/accounts')}
        />
        <ListItem
          icon={<ItemIcon icon="pie-chart-outline" />}
          title="Budgets"
          onPress={() => router.push('/budgets')}
        />
      </Card>
      <DataSettings />
    </Screen>
  );
}
