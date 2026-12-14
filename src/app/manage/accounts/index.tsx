import { router } from 'expo-router';
import { Button, Card, EmptyState, ListItem, Screen, Text } from '@/components/ui';
import { ACCOUNT_ICONS } from '@/constants/icons';
import { useAccountsWithBalance } from '@/features/accounts/hooks';
import {
  ItemIcon,
  ManageError,
  ManageHeader,
  usageLabel,
} from '@/features/management/ManagementUI';
import { formatMoney } from '@/lib/money';

export default function Accounts() {
  const query = useAccountsWithBalance();
  return (
    <Screen scroll edges={['left', 'right', 'bottom']}>
      <ManageHeader title="Accounts" fallback="/settings" />
      <Button label="Add account" onPress={() => router.push('/manage/accounts/edit')} />
      {query.isPending ? (
        <Text>Loading accounts…</Text>
      ) : query.isError ? (
        <ManageError message="Could not load accounts." />
      ) : query.data.length === 0 ? (
        <EmptyState
          icon="wallet-outline"
          title="No accounts"
          description="Add an account to track a balance."
        />
      ) : (
        query.data.map(({ account, balance, usageCount }) => (
          <Card key={account.id}>
            <ListItem
              icon={<ItemIcon icon={ACCOUNT_ICONS[account.type]} />}
              title={account.name}
              subtitle={`${account.currency} · ${usageLabel(usageCount)}`}
              right={
                <Text
                  className={
                    BigInt(balance) < 0n
                      ? 'font-semibold !text-red-700 dark:!text-red-300'
                      : 'font-semibold'
                  }
                >
                  {formatMoney(BigInt(balance), account.currency)}
                </Text>
              }
              onPress={() =>
                router.push({ pathname: '/manage/accounts/edit', params: { id: account.id } })
              }
            />
          </Card>
        ))
      )}
    </Screen>
  );
}
