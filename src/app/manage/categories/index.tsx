import { router } from 'expo-router';
import { useState } from 'react';
import {
  Card,
  Button,
  EmptyState,
  ListItem,
  Screen,
  SegmentedControl,
  Text,
} from '@/components/ui';
import type { CategoryType } from '@/db/schema';
import { useCategoriesWithUsage } from '@/features/categories/hooks';
import {
  ItemIcon,
  ManageError,
  ManageHeader,
  TYPE_OPTIONS,
  usageLabel,
} from '@/features/management/ManagementUI';

export default function Categories() {
  const [type, setType] = useState<CategoryType>('expense');
  const query = useCategoriesWithUsage();
  const rows = query.data?.filter(({ category }) => category.type === type) ?? [];
  return (
    <Screen scroll edges={['left', 'right', 'bottom']}>
      <ManageHeader title="Categories" fallback="/settings" />
      <SegmentedControl options={TYPE_OPTIONS} value={type} onChange={setType} />
      <Button
        label="Add category"
        onPress={() => router.push({ pathname: '/manage/categories/edit', params: { type } })}
      />
      {query.isPending ? (
        <Text>Loading categories…</Text>
      ) : query.isError ? (
        <ManageError message="Could not load categories." />
      ) : rows.length === 0 ? (
        <EmptyState
          icon="pricetags-outline"
          title="No categories"
          description="Add a category to organize your transactions."
        />
      ) : (
        <Card className="gap-1">
          {rows.map(({ category, usageCount }) => (
            <ListItem
              key={category.id}
              icon={<ItemIcon icon={category.icon} color={category.color} />}
              title={category.name}
              subtitle={usageLabel(usageCount)}
              right={
                category.isDefault ? (
                  <Text
                    variant="caption"
                    className="rounded-full bg-slate-100 px-2 py-1 dark:bg-slate-800"
                  >
                    Default
                  </Text>
                ) : undefined
              }
              onPress={() =>
                router.push({ pathname: '/manage/categories/edit', params: { id: category.id } })
              }
            />
          ))}
        </Card>
      )}
    </Screen>
  );
}
