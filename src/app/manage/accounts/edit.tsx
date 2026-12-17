import { useSettingsStore } from '@/store/settingsStore';
import { zodResolver } from '@hookform/resolvers/zod';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { Pressable, View } from 'react-native';
import { Button, FilterChip, FormField, Screen, Text } from '@/components/ui';
import { ACCOUNT_ICONS } from '@/constants/icons';
import type { Account } from '@/db/schema';
import {
  useAccount,
  useAccounts,
  useCreateAccount,
  useDeleteAccount,
  useReassignAndDeleteAccount,
  useUpdateAccount,
} from '@/features/accounts/hooks';
import {
  accountSchema,
  CURRENCIES,
  type AccountFormInput,
  type AccountFormValues,
} from '@/features/accounts/schema';
import {
  DeleteDialog,
  goBack,
  ManageError,
  ManageForm,
  ManageHeader,
  ManageInput,
} from '@/features/management/ManagementUI';
import { useTheme } from '@/hooks/useTheme';
import { minorToEntry } from '@/lib/amountSchema';

const fallback = '/manage/accounts';
const types = ['cash', 'bank', 'card', 'other'] as const;
const typeNames = { cash: 'Cash', bank: 'Bank', card: 'Card', other: 'Other' };

function AccountForm({ account, usageCount }: { account?: Account; usageCount: number }) {
  const [deleting, setDeleting] = useState(false);
  const all = useAccounts();
  const create = useCreateAccount();
  const update = useUpdateAccount();
  const remove = useDeleteAccount();
  const reassign = useReassignAndDeleteAccount();
  const preferred = useSettingsStore((s) => s.defaultCurrency);
  const { colors } = useTheme();
  const {
    control,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<AccountFormInput, unknown, AccountFormValues>({
    resolver: zodResolver(accountSchema),
    defaultValues: {
      name: account?.name ?? '',
      type: account?.type ?? 'cash',
      currency: CURRENCIES.find((currency) => currency === account?.currency) ?? preferred,
      initialBalance: minorToEntry(account?.initialBalance ?? 0),
    },
  });
  const id = account?.id;
  const targets =
    all.data?.filter((item) => item.id !== id && item.currency === account?.currency) ?? [];
  const blocked = all.isError
    ? 'Could not check available accounts.'
    : all.isPending
      ? 'Loading accounts…'
      : (all.data?.length ?? 0) <= 1
        ? 'The last account cannot be deleted.'
        : usageCount > 0 && !targets.length
          ? 'There is no other account with the same currency. Add one before deleting this account.'
          : undefined;
  const close = () => goBack(fallback);
  async function save(values: AccountFormValues) {
    try {
      if (id) await update.mutateAsync({ id, changes: values });
      else await create.mutateAsync(values);
      close();
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Could not save account.';
      setError(message.includes('name') ? 'name' : 'root', { message });
    }
  }

  return (
    <ManageForm>
      <FormField label="Name" error={errors.name?.message}>
        <Controller
          control={control}
          name="name"
          render={({ field }) => (
            <ManageInput
              accessibilityLabel="Name"
              value={field.value}
              onChangeText={field.onChange}
              onBlur={field.onBlur}
            />
          )}
        />
      </FormField>
      <FormField label="Type" error={errors.type?.message}>
        <Controller
          control={control}
          name="type"
          render={({ field }) => (
            <View className="flex-row flex-wrap gap-2">
              {types.map((type) => (
                <Pressable
                  key={type}
                  accessibilityRole="radio"
                  accessibilityLabel={typeNames[type]}
                  accessibilityState={{ checked: field.value === type }}
                  onPress={() => field.onChange(type)}
                  className={`min-h-11 flex-row items-center gap-2 rounded-full border px-3 ${field.value === type ? 'border-blue-600 bg-blue-100 dark:border-blue-300 dark:bg-blue-950' : 'border-slate-200 dark:border-slate-700'}`}
                >
                  <Ionicons name={ACCOUNT_ICONS[type]} size={20} color={colors.primary} />
                  <Text>{typeNames[type]}</Text>
                </Pressable>
              ))}
            </View>
          )}
        />
      </FormField>
      <FormField label="Currency" error={errors.currency?.message}>
        <Controller
          control={control}
          name="currency"
          render={({ field }) =>
            usageCount > 0 ? (
              <Text>{account?.currency} · Locked while transactions use this account</Text>
            ) : (
              <View className="flex-row flex-wrap gap-2">
                {CURRENCIES.map((currency) => (
                  <FilterChip
                    key={currency}
                    label={currency}
                    selected={currency === field.value}
                    onPress={() => field.onChange(currency)}
                  />
                ))}
              </View>
            )
          }
        />
        <Text variant="caption">Amounts in different currencies are not converted.</Text>
      </FormField>
      <FormField label="Initial balance" error={errors.initialBalance?.message}>
        <Controller
          control={control}
          name="initialBalance"
          render={({ field }) => (
            <ManageInput
              accessibilityLabel="Initial balance"
              value={field.value}
              onChangeText={field.onChange}
              onBlur={field.onBlur}
              keyboardType="numbers-and-punctuation"
            />
          )}
        />
      </FormField>
      <ManageError message={errors.root?.message} />
      <Button
        label="Save account"
        loading={isSubmitting}
        onPress={() => void handleSubmit(save)()}
      />
      {id && (
        <Button
          label="Delete account"
          variant="ghost"
          disabled={isSubmitting}
          onPress={() => setDeleting(true)}
        />
      )}
      {id && deleting && (
        <DeleteDialog
          noun="account"
          count={usageCount}
          targets={targets}
          blocked={blocked}
          onCancel={() => setDeleting(false)}
          onConfirm={async (targetId) => {
            if (targetId) await reassign.mutateAsync({ id, targetId });
            else await remove.mutateAsync(id);
            close();
          }}
        />
      )}
    </ManageForm>
  );
}

export default function EditAccount() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const query = useAccount(id);
  return (
    <>
      <ManageHeader title={id ? 'Edit account' : 'Add account'} fallback={fallback} />
      {id && !query.data ? (
        <Screen>
          <Text>
            {query.isPending
              ? 'Loading account…'
              : query.isError
                ? 'Could not load account.'
                : 'Account not found.'}
          </Text>
        </Screen>
      ) : (
        <AccountForm
          key={id ?? 'new'}
          account={query.data?.account}
          usageCount={query.data?.usageCount ?? 0}
        />
      )}
    </>
  );
}
