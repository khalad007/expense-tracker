import { useLedgerRevision } from '@/features/data/hooks';
import { useSettingsStore } from '@/store/settingsStore';
import { router } from 'expo-router';
import { useCallback, useMemo, useRef, useState } from 'react';
import {
  Alert,
  Platform,
  ScrollView,
  SectionList,
  View,
  type SectionListRenderItem,
} from 'react-native';

import {
  Button,
  Card,
  EmptyState,
  FAB,
  FilterChip,
  Screen,
  SearchBar,
  Text,
} from '@/components/ui';
import { useAccounts } from '@/features/accounts/hooks';
import { useCategories } from '@/features/categories/hooks';
import { FilterSheet } from '@/features/transactions/components/FilterSheet';
import { SectionHeader } from '@/features/transactions/components/SectionHeader';
import { TransactionRow } from '@/features/transactions/components/TransactionRow';
import {
  groupTransactionsByDate,
  totalsByCurrency,
  type TransactionSection,
} from '@/features/transactions/grouping';
import { useDeleteTransaction, useTransactions } from '@/features/transactions/hooks';
import type {
  TransactionFilters,
  TransactionWithDetails,
} from '@/features/transactions/repository';
import { useDebounce } from '@/hooks/useDebounce';
import { getDateRangeForPreset, type DatePreset } from '@/lib/dates';
import { formatMoney } from '@/lib/money';

const types = [
  ['all', 'All types'],
  ['income', 'Income'],
  ['expense', 'Expense'],
] as const;
const dates = [
  ['all', 'All dates'],
  ['today', 'Today'],
  ['week', 'Week'],
  ['month', 'Month'],
  ['lastMonth', 'Last month'],
] as const;
const noTransactions: TransactionWithDetails[] = [];
const rowKey = (item: TransactionWithDetails) => item.transaction.id;
const renderSectionHeader = ({ section }: { section: TransactionSection }) => (
  <SectionHeader section={section} />
);

function TransactionSummary({ items }: { items: readonly TransactionWithDetails[] }) {
  const totals = useMemo(() => totalsByCurrency(items), [items]);
  const preferred = useSettingsStore((s) => s.defaultCurrency);
  const values = totals.length ? totals : [{ currency: preferred, income: 0, expense: 0, net: 0 }];
  return (
    <Card className="gap-3">
      <Text variant="subtitle">Summary</Text>
      {values.map(({ currency, income, expense, net }) => (
        <View key={currency} className="flex-row flex-wrap justify-between gap-3">
          <View>
            <Text variant="caption">Income</Text>
            <Text className="font-semibold !text-green-700 dark:!text-green-300">
              {formatMoney(income, currency)}
            </Text>
          </View>
          <View>
            <Text variant="caption">Expense</Text>
            <Text className="font-semibold !text-red-700 dark:!text-red-300">
              {formatMoney(expense, currency)}
            </Text>
          </View>
          <View>
            <Text variant="caption">Net</Text>
            <Text className="font-semibold">{formatMoney(net, currency)}</Text>
          </View>
        </View>
      ))}
    </Card>
  );
}

export default function Transactions() {
  const revision = useLedgerRevision();
  return <TransactionList key={revision} />;
}
function TransactionList() {
  const [search, setSearch] = useState('');
  const [type, setType] = useState<NonNullable<TransactionFilters['type']>>('all');
  const [preset, setPreset] = useState<DatePreset>('all');
  const [categoryId, setCategoryId] = useState<string>();
  const [accountId, setAccountId] = useState<string>();
  const [showFilters, setShowFilters] = useState(false);
  const openRow = useRef<{ id: string; close: () => void } | null>(null);
  const term = useDebounce(search.trim(), 300);
  const { firstDayOfWeek, dateFormat } = useSettingsStore();
  const range = getDateRangeForPreset(preset, new Date(), firstDayOfWeek);
  const filters = { search: search.trim() ? term : '', type, categoryId, accountId, ...range };
  const query = useTransactions(filters);
  const { refetch } = query;
  const items = query.data ?? noTransactions;
  const sections = useMemo(
    () =>
      groupTransactionsByDate(items, new Date(), dateFormat).map((section) => ({
        ...section,
        key: section.dateKey,
      })),
    [items, dateFormat],
  );
  const { data: categories = [] } = useCategories();
  const { data: accounts = [] } = useAccounts();
  const { mutateAsync: deleteTransaction } = useDeleteTransaction();
  const filterCount =
    Number(type !== 'all') +
    Number(preset !== 'all') +
    Number(Boolean(categoryId)) +
    Number(Boolean(accountId));
  const filtering = filterCount > 0 || Boolean(filters.search);
  const clearSearch = useCallback(() => setSearch(''), []);
  const clearFilters = useCallback(() => {
    setType('all');
    setPreset('all');
    setCategoryId(undefined);
    setAccountId(undefined);
    setSearch('');
  }, []);
  const add = useCallback(() => router.push('/add-transaction'), []);
  const edit = useCallback(
    (id: string) => router.push({ pathname: '/add-transaction', params: { id } }),
    [],
  );
  const refresh = useCallback(() => {
    openRow.current?.close();
    void refetch();
  }, [refetch]);
  const onOpen = useCallback((id: string, close: () => void) => {
    if (openRow.current?.id !== id) openRow.current?.close();
    openRow.current = { id, close };
  }, []);
  const confirmDelete = useCallback(
    (id: string) => {
      const remove = async () => {
        try {
          await deleteTransaction(id);
        } catch {
          if (Platform.OS === 'web') window.alert('Could not delete the transaction.');
          else Alert.alert('Could not delete the transaction.');
        }
      };
      if (Platform.OS === 'web') {
        if (window.confirm('Delete this transaction?')) void remove();
      } else {
        Alert.alert('Delete transaction?', 'This action cannot be undone.', [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Delete', style: 'destructive', onPress: () => void remove() },
        ]);
      }
    },
    [deleteTransaction],
  );
  const renderItem = useCallback<SectionListRenderItem<TransactionWithDetails, TransactionSection>>(
    ({ item }) => (
      <TransactionRow item={item} onEdit={edit} onDelete={confirmDelete} onOpen={onOpen} />
    ),
    [edit, confirmDelete, onOpen],
  );
  const closeFilters = useCallback(() => setShowFilters(false), []);

  return (
    <Screen
      edges={['left', 'right']}
      overlay={<FAB icon="add" label="Add transaction" onPress={add} />}
    >
      <View className="gap-2">
        <SearchBar
          label="Search transactions"
          value={search}
          onChangeText={setSearch}
          onClear={clearSearch}
        />
        <View>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            contentContainerClassName="gap-2"
          >
            {types.map(([value, label]) => (
              <FilterChip
                key={value}
                label={label}
                selected={type === value}
                onPress={() => {
                  setType(value);
                  const category = categories.find(({ id }) => id === categoryId);
                  if (value !== 'all' && category && category.type !== value)
                    setCategoryId(undefined);
                }}
              />
            ))}
          </ScrollView>
        </View>
        <View>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            contentContainerClassName="gap-2"
          >
            {dates.map(([value, label]) => (
              <FilterChip
                key={value}
                label={label}
                selected={preset === value}
                onPress={() => setPreset(value)}
              />
            ))}
          </ScrollView>
        </View>
        <View className="flex-row flex-wrap items-center gap-2">
          <FilterChip
            label="More filters"
            count={filterCount}
            onPress={() => setShowFilters(true)}
          />
          {(filterCount > 0 || search.length > 0) && (
            <FilterChip label="Clear all" onPress={clearFilters} />
          )}
          {Platform.OS === 'web' && <FilterChip label="Refresh" onPress={refresh} />}
        </View>
      </View>
      <SectionList<TransactionWithDetails, TransactionSection>
        style={{ flex: 1 }}
        sections={sections}
        renderItem={renderItem}
        keyExtractor={rowKey}
        renderSectionHeader={renderSectionHeader}
        stickySectionHeadersEnabled
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingBottom: 96 }}
        onRefresh={refresh}
        refreshing={query.isRefetching}
        ListHeaderComponent={query.data ? <TransactionSummary items={items} /> : undefined}
        ListEmptyComponent={
          query.isPending ? (
            <Text>Loading transactions…</Text>
          ) : query.isError ? (
            <View className="gap-3">
              <Text accessibilityRole="alert">Could not load transactions.</Text>
              <Button label="Retry" onPress={refresh} />
            </View>
          ) : filtering ? (
            <View>
              <EmptyState
                icon="search-outline"
                title="No results match your filters"
                description="Try a different search or clear the filters."
              />
              <Button label="Clear filters" variant="secondary" onPress={clearFilters} />
            </View>
          ) : (
            <View>
              <EmptyState
                icon="list-outline"
                title="No transactions yet"
                description="Your income and expenses will appear here."
              />
              <Button label="Add a transaction" onPress={add} />
            </View>
          )
        }
      />
      <FilterSheet
        visible={showFilters}
        categories={
          type === 'all' ? categories : categories.filter((category) => category.type === type)
        }
        accounts={accounts}
        categoryId={categoryId}
        accountId={accountId}
        onCategory={setCategoryId}
        onAccount={setAccountId}
        onClose={closeFilters}
      />
    </Screen>
  );
}
