import { router, Stack, useLocalSearchParams } from 'expo-router';

import { Button, Screen, Text } from '@/components/ui';
import { useAccounts } from '@/features/accounts/hooks';
import { useTransaction } from '@/features/transactions/hooks';
import { TransactionForm } from '@/features/transactions/TransactionForm';

function close() {
  if (router.canDismiss()) router.dismiss();
  else router.replace('/');
}

export default function AddTransaction() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const accounts = useAccounts();
  const transaction = useTransaction(id);
  const title = id ? 'Edit Transaction' : 'Add Transaction';
  const pending = accounts.isPending || (Boolean(id) && transaction.isPending);
  const message = pending
    ? 'Loading transaction form…'
    : accounts.isError || transaction.isError
      ? 'Could not load the transaction form.'
      : 'Transaction not found.';

  return (
    <>
      <Stack.Screen options={{ title }} />
      {accounts.data && (!id || transaction.data) ? (
        <TransactionForm
          key={id ?? 'new'}
          accounts={accounts.data}
          transaction={transaction.data?.transaction}
          onClose={close}
        />
      ) : (
        <Screen edges={['left', 'right', 'bottom']}>
          <Text accessibilityRole={pending ? undefined : 'alert'}>{message}</Text>
          <Button label="Cancel" variant="secondary" onPress={close} />
        </Screen>
      )}
    </>
  );
}
