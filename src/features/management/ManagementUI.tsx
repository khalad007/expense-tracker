import Ionicons from '@expo/vector-icons/Ionicons';
import { type Href, router, Stack } from 'expo-router';
import { useHeaderHeight } from 'expo-router/react-navigation';
import { type ReactNode, useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  TextInput,
  View,
  type TextInputProps,
} from 'react-native';
import { Button, Card, FilterChip, Screen, Text } from '@/components/ui';
import type { IconName } from '@/constants/icons';
import { useTheme } from '@/hooks/useTheme';

export const TYPE_OPTIONS = [
  { value: 'expense', label: 'Expense', tone: 'expense' },
  { value: 'income', label: 'Income', tone: 'income' },
] as const;

export function goBack(fallback: Href) {
  if (router.canGoBack()) router.back();
  else router.replace(fallback);
}

export function ManageHeader({ title, fallback }: { title: string; fallback: Href }) {
  const { colors } = useTheme();
  return (
    <Stack.Screen
      options={{
        title,
        headerLeft: () => (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Back"
            onPress={() => goBack(fallback)}
            className="min-h-11 min-w-11 justify-center"
          >
            <Ionicons name="arrow-back" size={24} color={colors.text} />
          </Pressable>
        ),
      }}
    />
  );
}

export function ItemIcon({ icon, color }: { icon: IconName; color?: string }) {
  const { colors } = useTheme();
  return (
    <View
      className="h-10 w-10 items-center justify-center rounded-full"
      style={{ backgroundColor: color ?? colors.primary }}
    >
      <Ionicons name={icon} size={20} color={color ? 'white' : colors.background} />
    </View>
  );
}

export function usageLabel(count: number) {
  return `${count} transaction${count === 1 ? '' : 's'}`;
}

export function ManageForm({ children }: { children: ReactNode }) {
  const offset = useHeaderHeight();
  return (
    <Screen edges={['left', 'right', 'bottom']}>
      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === 'web' ? undefined : 'padding'}
        keyboardVerticalOffset={offset}
      >
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerClassName="gap-4 pb-6">
          {children}
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}

export function ManageInput(props: TextInputProps) {
  return (
    <TextInput
      {...props}
      className="min-h-12 rounded-xl border border-slate-200 bg-white px-3 text-base text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-50"
    />
  );
}

export function ManageError({ message }: { message?: string }) {
  return message ? (
    <Text accessibilityRole="alert" className="!text-red-700 dark:!text-red-300">
      {message}
    </Text>
  ) : null;
}

type DeleteProps = {
  noun: 'category' | 'account';
  count: number;
  targets: readonly { id: string; name: string }[];
  blocked?: string;
  onCancel: () => void;
  onConfirm: (target?: string) => Promise<void>;
};

export function DeleteDialog({ noun, count, targets, blocked, onCancel, onConfirm }: DeleteProps) {
  const [target, setTarget] = useState<string>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  const moving = count > 0;
  async function confirm() {
    if (busy) return;
    setBusy(true);
    setError(undefined);
    try {
      await onConfirm(moving ? target : undefined);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not delete this item.');
      setBusy(false);
    }
  }
  return (
    <Modal visible transparent animationType="fade" onRequestClose={busy ? undefined : onCancel}>
      <View className="flex-1 items-center justify-center bg-black/50 p-5">
        <Card accessibilityViewIsModal className="max-h-[85%] w-full max-w-lg gap-4">
          <Text variant="title">Delete {noun}?</Text>
          {moving && (
            <Text>
              This {noun} is used by {usageLabel(count)}.
            </Text>
          )}
          {blocked ? (
            <Text>{blocked}</Text>
          ) : moving ? (
            <ScrollView className="shrink" keyboardShouldPersistTaps="handled">
              <Text variant="subtitle">Move transactions to</Text>
              <View className="mt-2 flex-row flex-wrap gap-2">
                {targets.map(({ id, name }) => (
                  <FilterChip
                    key={id}
                    label={name}
                    selected={target === id}
                    onPress={() => setTarget(id)}
                  />
                ))}
              </View>
            </ScrollView>
          ) : (
            <Text>This will permanently delete this {noun}.</Text>
          )}
          <ManageError message={error} />
          {!blocked && (
            <Button
              label={moving ? 'Move transactions and delete' : `Delete ${noun}`}
              loading={busy}
              disabled={moving && !target}
              onPress={() => void confirm()}
            />
          )}
          <Button label="Cancel" variant="secondary" disabled={busy} onPress={onCancel} />
        </Card>
      </View>
    </Modal>
  );
}
