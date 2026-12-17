import { useSettingsStore } from '@/store/settingsStore';
import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Alert, Platform, View } from 'react-native';
import { Button, CategoryChip, FilterChip, FormField, Skeleton, Text } from '@/components/ui';
import type { Budget, Category } from '@/db/schema';
import { useTotalBalance } from '@/features/accounts/hooks';
import { useCategoriesByType } from '@/features/categories/hooks';
import {
  useBudgets,
  useBudget,
  useCreateBudget,
  useUpdateBudget,
  useDeleteBudget,
} from '@/features/budgets/hooks';
import { budgetSchema } from '@/features/budgets/schema';
import { pickDisplayCurrency } from '@/features/dashboard/currency';
import {
  goBack,
  ManageError,
  ManageForm,
  ManageHeader,
  ManageInput,
} from '@/features/management/ManagementUI';
import { minorToEntry } from '@/lib/amountSchema';
import { currencySymbol } from '@/lib/money';
import { useTheme } from '@/hooks/useTheme';

export default function BudgetEditor() {
  const { id, categoryId, currency } = useLocalSearchParams<{
    id?: string;
    categoryId?: string;
    currency?: string;
  }>();
  const preferred = useSettingsStore((s) => s.defaultCurrency);
  const current = useBudget(id);
  const list = useBudgets();
  const categories = useCategoriesByType('expense');
  const balances = useTotalBalance();
  const currencies = balances.data?.map((row) => row.currency) ?? [];
  const queries = [list, categories, balances, ...(id ? [current] : [])];
  return (
    <ManageForm>
      <ManageHeader title={id ? 'Edit budget' : 'Add budget'} fallback="/budgets" />
      {queries.some((q) => q.isError) ? (
        <Button
          label="Retry loading budgets"
          onPress={() => queries.forEach((q) => void q.refetch())}
        />
      ) : queries.some((q) => q.isPending) ? (
        <Skeleton className="h-48" />
      ) : id && !current.data ? (
        <Text>Budget no longer exists.</Text>
      ) : (
        <Editor
          key={id ?? 'new'}
          budget={current.data ?? undefined}
          rows={list.data ?? []}
          categories={categories.data ?? []}
          currencies={currencies}
          initialCurrency={
            currency && currencies.includes(currency)
              ? currency
              : pickDisplayCurrency(balances.data ?? [], preferred)
          }
          initialCategory={categories.data?.find((c) => c.id === categoryId)?.id ?? ''}
        />
      )}
    </ManageForm>
  );
}
type Props = {
  budget?: Budget;
  rows: Budget[];
  categories: Category[];
  currencies: string[];
  initialCurrency: string;
  initialCategory: string;
};
function Editor({ budget, rows, categories, currencies, initialCurrency, initialCategory }: Props) {
  const { colors } = useTheme();
  const [currency, setCurrency] = useState(budget?.currency ?? initialCurrency);
  const [categoryId, setCategory] = useState<string | null>(
    budget ? budget.categoryId : initialCategory,
  );
  const [amount, setAmount] = useState(budget ? minorToEntry(budget.amount) : '');
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState('');
  const create = useCreateBudget(),
    update = useUpdateBudget(),
    remove = useDeleteBudget();
  const busy = create.isPending || update.isPending || remove.isPending;
  const parsed = budgetSchema.safeParse({ categoryId, currency, amount });
  const errors = submitted ? parsed.error?.flatten().fieldErrors : undefined;
  const used = (id: string | null, code = currency) =>
    rows.some((row) => row.currency === code && row.categoryId === id && row.id !== budget?.id);
  const options = [
    {
      id: null,
      name: 'Overall (all categories)',
      icon: 'wallet-outline' as const,
      color: colors.primary,
    },
    ...categories,
  ];
  async function submit(deleting = false) {
    if (busy) return;
    setError('');
    try {
      if (deleting && budget) await remove.mutateAsync(budget.id);
      else {
        setSubmitted(true);
        if (!parsed.success) return;
        if (budget)
          await update.mutateAsync({ id: budget.id, changes: { amount: parsed.data.amount } });
        else await create.mutateAsync(parsed.data);
      }
      goBack('/budgets');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not change the budget.');
    }
  }
  function confirmDelete() {
    if (Platform.OS === 'web') {
      if (window.confirm('Delete this monthly budget?')) void submit(true);
      return;
    }
    Alert.alert(
      'Delete budget?',
      'This removes the limit for every month. Your transactions will stay.',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Delete', style: 'destructive', onPress: () => void submit(true) },
      ],
    );
  }
  return (
    <>
      <Text variant="muted">This limit applies every month.</Text>
      <FormField label="Currency" error={errors?.currency?.[0]}>
        {budget ? (
          <Text>{currency}</Text>
        ) : (
          <View className="flex-row flex-wrap gap-2">
            {currencies.map((code) => (
              <FilterChip
                key={code}
                label={code}
                selected={currency === code}
                onPress={() => {
                  setCurrency(code);
                  if (used(categoryId, code)) setCategory('');
                  setError('');
                }}
              />
            ))}
          </View>
        )}
      </FormField>
      <FormField label="Category" error={errors?.categoryId?.[0]}>
        {budget ? (
          <Text>{options.find((o) => o.id === categoryId)?.name}</Text>
        ) : (
          <View className="flex-row flex-wrap gap-2">
            {options.map((o) => (
              <View key={o.id ?? 'overall'} className={used(o.id) ? 'opacity-40' : ''}>
                <CategoryChip
                  label={o.name}
                  icon={o.icon}
                  color={o.color}
                  selected={categoryId === o.id}
                  disabled={busy || used(o.id)}
                  onPress={() => {
                    setCategory(o.id);
                    setError('');
                  }}
                />
              </View>
            ))}
          </View>
        )}
      </FormField>
      <FormField label="Monthly limit" error={errors?.amount?.[0]}>
        <View className="flex-row items-center gap-3">
          <Text variant="title">{currencySymbol(currency)}</Text>
          <View className="flex-1">
            <ManageInput
              accessibilityLabel="Monthly limit"
              placeholder="0.00"
              placeholderTextColor={colors.mutedText}
              keyboardType="decimal-pad"
              editable={!busy}
              value={amount}
              onChangeText={setAmount}
            />
          </View>
        </View>
      </FormField>
      <ManageError message={error} />
      <Button
        label="Save budget"
        loading={create.isPending || update.isPending}
        disabled={busy}
        onPress={() => void submit()}
      />
      {budget && (
        <Button
          label="Delete budget"
          loading={remove.isPending}
          disabled={busy}
          variant="secondary"
          onPress={confirmDelete}
        />
      )}
    </>
  );
}
