import { Modal, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button, FilterChip, Text } from '@/components/ui';
import type { Account, Category } from '@/db/schema';

type FilterSheetProps = {
  visible: boolean;
  categories: readonly Category[];
  accounts: readonly Account[];
  categoryId?: string;
  accountId?: string;
  onCategory: (id?: string) => void;
  onAccount: (id?: string) => void;
  onClose: () => void;
};

export function FilterSheet({
  visible,
  categories,
  accounts,
  categoryId,
  accountId,
  onCategory,
  onAccount,
  onClose,
}: FilterSheetProps) {
  if (!visible) return null;
  return (
    <Modal transparent visible animationType="slide" onRequestClose={onClose}>
      <View className="flex-1 justify-end bg-black/50">
        <SafeAreaView edges={['bottom', 'left', 'right']} style={{ maxHeight: '85%' }}>
          <View
            accessibilityViewIsModal
            className="shrink rounded-t-3xl bg-white p-5 dark:bg-slate-900"
          >
            <Text accessibilityRole="header" variant="title">
              More filters
            </Text>
            <ScrollView
              className="my-4 shrink"
              keyboardShouldPersistTaps="handled"
              contentContainerClassName="gap-4"
            >
              <Text variant="subtitle">Category</Text>
              <View className="flex-row flex-wrap gap-2">
                <FilterChip
                  label="All categories"
                  selected={!categoryId}
                  onPress={() => onCategory()}
                />
                {categories.map(({ id, name, type }) => (
                  <FilterChip
                    key={id}
                    label={`${name} · ${type}`}
                    selected={categoryId === id}
                    onPress={() => onCategory(id)}
                  />
                ))}
              </View>
              <Text variant="subtitle">Account</Text>
              <View className="flex-row flex-wrap gap-2">
                <FilterChip
                  label="All accounts"
                  selected={!accountId}
                  onPress={() => onAccount()}
                />
                {accounts.map(({ id, name }) => (
                  <FilterChip
                    key={id}
                    label={name}
                    selected={accountId === id}
                    onPress={() => onAccount(id)}
                  />
                ))}
              </View>
            </ScrollView>
            <Button label="Done" onPress={onClose} />
          </View>
        </SafeAreaView>
      </View>
    </Modal>
  );
}
