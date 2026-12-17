import { useSettingsStore } from '@/store/settingsStore';
import { currencySymbol } from '@/lib/money';
import { BudgetHint } from '@/features/budgets/components/BudgetHint';
import { zodResolver } from '@hookform/resolvers/zod';
import { useHeaderHeight } from 'expo-router/react-navigation';
import { useRef } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import {
  Alert,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  TextInput,
  View,
} from 'react-native';

import { Button, CategoryChip, FormField, Screen, SegmentedControl, Text } from '@/components/ui';
import type { Account, Transaction } from '@/db/schema';
import { useCategoriesByType } from '@/features/categories/hooks';
import {
  useCreateTransaction,
  useDeleteTransaction,
  useUpdateTransaction,
} from '@/features/transactions/hooks';
import {
  transactionFormSchema,
  type TransactionFormInput,
  type TransactionFormValues,
} from '@/features/transactions/schema';
import { TransactionDateField } from '@/features/transactions/TransactionDateField';
import { useTheme } from '@/hooks/useTheme';

const transactionTypes = [
  { value: 'expense', label: 'Expense', tone: 'expense' },
  { value: 'income', label: 'Income', tone: 'income' },
] as const;

const inputStyle =
  'rounded-xl border border-slate-200 bg-white px-3 py-3 text-base text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-50';

function initialValues(
  accounts: Account[],
  defaultId: string | null,
  transaction?: Transaction,
): TransactionFormInput {
  if (transaction) {
    const { type, amount, categoryId, accountId, date, note } = transaction;
    const digits = String(amount).padStart(3, '0');
    return {
      type,
      categoryId,
      accountId,
      amount: `${digits.slice(0, -2)}.${digits.slice(-2)}`,
      date: new Date(date),
      note: note ?? '',
    };
  }

  const initialAccount = accounts.find((a) => a.id === defaultId) ?? accounts[0];
  return {
    type: 'expense',
    amount: '',
    accountId: initialAccount?.id ?? '',
    categoryId: '',
    date: new Date(),
    note: '',
  };
}

type TransactionFormProps = {
  accounts: Account[];
  transaction?: Transaction;
  onClose: () => void;
};

export function TransactionForm({ accounts, transaction, onClose }: TransactionFormProps) {
  const defaultId = useSettingsStore((s) => s.defaultAccountId);
  const headerHeight = useHeaderHeight();
  const { colors } = useTheme();
  const createTransaction = useCreateTransaction();
  const updateTransaction = useUpdateTransaction();
  const deleteTransaction = useDeleteTransaction();
  const working = useRef(false);
  const {
    control,
    setValue,
    clearErrors,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<TransactionFormInput, unknown, TransactionFormValues>({
    resolver: zodResolver(transactionFormSchema),
    defaultValues: initialValues(accounts, defaultId, transaction),
  });
  const [type, accountId, amount, categoryId, date] = useWatch({
    control,
    name: ['type', 'accountId', 'amount', 'categoryId', 'date'],
  });
  const categories = useCategoriesByType(type ?? transaction?.type ?? 'expense');
  const account = accounts.find(({ id }) => id === accountId);
  const busy = isSubmitting || deleteTransaction.isPending;

  function finish(message: string) {
    onClose();
    if (Platform.OS === 'web') window.alert(message);
    else Alert.alert(message);
  }

  async function save(data: TransactionFormValues) {
    if (working.current) return;

    if (
      !categories.data?.some(
        (category) => category.id === data.categoryId && category.type === data.type,
      )
    ) {
      setError('categoryId', { message: 'Choose a category for this transaction type.' });
      return;
    }
    if (!accounts.some(({ id }) => id === data.accountId)) {
      setError('accountId', { message: 'Choose an account.' });
      return;
    }

    working.current = true;
    Keyboard.dismiss();
    clearErrors('root');
    try {
      const values = { ...data, date: data.date.getTime(), note: data.note?.trim() || null };
      if (transaction) {
        const saved = await updateTransaction.mutateAsync({ id: transaction.id, changes: values });
        if (!saved) throw new Error('The transaction no longer exists.');
      } else {
        await createTransaction.mutateAsync(values);
      }
      finish('Transaction saved');
    } catch (error) {
      setError('root', {
        message: error instanceof Error ? error.message : 'Could not save the transaction.',
      });
    } finally {
      working.current = false;
    }
  }

  async function remove() {
    if (!transaction || working.current) return;
    working.current = true;
    Keyboard.dismiss();
    clearErrors('root');
    try {
      await deleteTransaction.mutateAsync(transaction.id);
      finish('Transaction deleted');
    } catch (error) {
      setError('root', {
        message: error instanceof Error ? error.message : 'Could not delete the transaction.',
      });
    } finally {
      working.current = false;
    }
  }

  function confirmDelete() {
    if (Platform.OS === 'web') {
      if (window.confirm('Delete this transaction?')) void remove();
      return;
    }
    Alert.alert('Delete transaction?', 'This action cannot be undone.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => void remove() },
    ]);
  }

  return (
    <Screen edges={['left', 'right', 'bottom']}>
      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === 'web' ? undefined : 'padding'}
        keyboardVerticalOffset={headerHeight}
      >
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerClassName="gap-5 pb-5">
          <FormField label="Type" error={errors.type?.message}>
            <Controller
              control={control}
              name="type"
              render={({ field }) => (
                <SegmentedControl
                  options={transactionTypes}
                  value={field.value}
                  disabled={busy}
                  onChange={(next) => {
                    if (next === field.value) return;
                    field.onChange(next);
                    setValue('categoryId', '', { shouldDirty: true });
                    clearErrors('categoryId');
                  }}
                />
              )}
            />
          </FormField>

          <FormField label="Amount" error={errors.amount?.message}>
            <View className="flex-row items-center gap-2">
              {account && <Text variant="title">{currencySymbol(account.currency)}</Text>}
              <Controller
                control={control}
                name="amount"
                render={({ field }) => (
                  <TextInput
                    ref={field.ref}
                    accessibilityLabel="Amount"
                    value={field.value}
                    onChangeText={field.onChange}
                    onBlur={field.onBlur}
                    keyboardType="decimal-pad"
                    autoFocus
                    editable={!busy}
                    placeholder="0.00"
                    placeholderTextColor={colors.mutedText}
                    className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-white px-3 py-3 text-4xl font-semibold text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-50"
                  />
                )}
              />
            </View>
          </FormField>

          {type === 'expense' && account && !!categoryId && date && !!amount && (
            <BudgetHint
              amount={amount}
              categoryId={categoryId}
              currency={account.currency}
              date={date}
              old={transaction}
              oldCurrency={accounts.find((a) => a.id === transaction?.accountId)?.currency}
            />
          )}
          <FormField label="Category" error={errors.categoryId?.message}>
            {categories.isPending && <Text variant="muted">Loading categories…</Text>}
            {categories.isError && <Text variant="muted">Could not load categories.</Text>}
            {categories.data?.length === 0 && (
              <Text variant="muted">No categories for this type.</Text>
            )}
            <Controller
              control={control}
              name="categoryId"
              render={({ field }) => (
                <View className="flex-row flex-wrap gap-2">
                  {categories.data?.map((category) => (
                    <CategoryChip
                      key={category.id}
                      label={category.name}
                      icon={category.icon}
                      color={category.color}
                      selected={field.value === category.id}
                      onPress={() => field.onChange(category.id)}
                      disabled={busy}
                    />
                  ))}
                </View>
              )}
            />
          </FormField>

          <FormField label="Account" error={errors.accountId?.message}>
            {accounts.length === 0 && <Text variant="muted">No accounts available.</Text>}
            <Controller
              control={control}
              name="accountId"
              render={({ field }) => (
                <View className="flex-row flex-wrap gap-2">
                  {accounts.map(({ id, name, currency }) => (
                    <Button
                      key={id}
                      label={`${name} · ${currency}`}
                      variant={field.value === id ? 'primary' : 'secondary'}
                      accessibilityState={{ selected: field.value === id }}
                      onPress={() => field.onChange(id)}
                      disabled={busy}
                    />
                  ))}
                </View>
              )}
            />
          </FormField>

          <FormField label="Date" error={errors.date?.message}>
            <Controller
              control={control}
              name="date"
              render={({ field }) => (
                <TransactionDateField
                  value={field.value}
                  onChange={field.onChange}
                  disabled={busy}
                />
              )}
            />
          </FormField>

          <FormField label="Note (optional)" error={errors.note?.message}>
            <Controller
              control={control}
              name="note"
              render={({ field }) => (
                <>
                  <TextInput
                    ref={field.ref}
                    accessibilityLabel="Note"
                    value={field.value ?? ''}
                    onChangeText={field.onChange}
                    onBlur={field.onBlur}
                    multiline
                    maxLength={200}
                    editable={!busy}
                    textAlignVertical="top"
                    className={`${inputStyle} min-h-24`}
                  />
                  <Text variant="caption" className="text-right">
                    {field.value?.length ?? 0}/200
                  </Text>
                </>
              )}
            />
          </FormField>

          {errors.root?.message && (
            <Text accessibilityRole="alert" className="!text-red-700 dark:!text-red-300">
              {errors.root.message}
            </Text>
          )}
          <Button
            label="Save"
            loading={isSubmitting}
            disabled={busy}
            onPress={() => void handleSubmit(save)()}
          />
          <Button label="Cancel" variant="secondary" disabled={busy} onPress={onClose} />
          {transaction && (
            <Button
              label="Delete transaction"
              variant="ghost"
              loading={deleteTransaction.isPending}
              disabled={busy}
              onPress={confirmDelete}
            />
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}
