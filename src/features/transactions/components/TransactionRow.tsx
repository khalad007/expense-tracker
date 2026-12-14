import Ionicons from '@expo/vector-icons/Ionicons';
import { memo, useCallback, useRef, useState } from 'react';
import { Pressable, View } from 'react-native';
import Swipeable, {
  SwipeDirection,
  type SwipeableMethods,
} from 'react-native-gesture-handler/ReanimatedSwipeable';

import { Text } from '@/components/ui';
import type { TransactionWithDetails } from '@/features/transactions/repository';
import { formatMoney } from '@/lib/money';

type RowProps = {
  item: TransactionWithDetails;
  onEdit: (id: string) => void;
  onDelete?: (id: string) => void;
  onOpen?: (id: string, close: () => void) => void;
};

export const TransactionRow = memo(function TransactionRow({
  item,
  onEdit,
  onDelete,
  onOpen,
}: RowProps) {
  const { transaction, category, account } = item;
  const { id, note, type, amount } = transaction;
  const swipeable = useRef<SwipeableMethods>(null);
  const [direction, setDirection] = useState<SwipeDirection | null>(null);
  const close = useCallback(() => swipeable.current?.close(), []);
  const edit = useCallback(() => {
    close();
    onEdit(id);
  }, [close, id, onEdit]);
  const remove = useCallback(() => {
    close();
    onDelete?.(id);
  }, [close, id, onDelete]);
  const markOpen = useCallback(
    (next: SwipeDirection) => {
      setDirection(next);
      onOpen?.(id, close);
    },
    [close, id, onOpen],
  );
  const markClosed = useCallback(() => setDirection(null), []);
  const editRevealed = direction === SwipeDirection.RIGHT;
  const deleteRevealed = direction === SwipeDirection.LEFT;
  const income = type === 'income';

  const content = (
    <Pressable
      accessibilityRole="button"
      accessibilityActions={
        onDelete ? [{ name: 'delete', label: 'Delete transaction' }] : undefined
      }
      onAccessibilityAction={(event) => {
        if (event.nativeEvent.actionName === 'delete') remove();
      }}
      onPress={edit}
      className="min-h-20 flex-row items-center gap-3 border-b border-slate-200 bg-white px-3 py-3 dark:border-slate-700 dark:bg-slate-900"
    >
      <View
        className="h-10 w-10 items-center justify-center rounded-full"
        style={{ backgroundColor: category.color }}
      >
        <Ionicons name={category.icon} color="#fff" size={20} />
      </View>
      <View className="min-w-0 flex-1">
        <Text numberOfLines={1} className="font-semibold">
          {category.name}
        </Text>
        {note ? (
          <Text variant="muted" numberOfLines={1}>
            {note}
          </Text>
        ) : null}
        <Text variant="caption" numberOfLines={1}>
          {account.name}
        </Text>
      </View>
      <Text
        numberOfLines={1}
        className={
          income
            ? 'max-w-[55%] font-semibold !text-green-700 dark:!text-green-300'
            : 'max-w-[55%] font-semibold !text-red-700 dark:!text-red-300'
        }
      >
        {income ? '+' : '−'}
        {formatMoney(amount, account.currency)}
      </Text>
    </Pressable>
  );
  if (!onDelete || !onOpen) return content;

  return (
    <Swipeable
      ref={swipeable}
      overshootLeft={false}
      overshootRight={false}
      onSwipeableWillOpen={markOpen}
      onSwipeableWillClose={markClosed}
      renderLeftActions={() => (
        <Pressable
          accessible={editRevealed}
          accessibilityRole="button"
          tabIndex={editRevealed ? 0 : -1}
          onPress={edit}
          className="w-24 items-center justify-center bg-blue-700 dark:bg-blue-800"
        >
          <Text className="!text-white dark:!text-white">Edit</Text>
        </Pressable>
      )}
      renderRightActions={() => (
        <Pressable
          accessible={deleteRevealed}
          accessibilityRole="button"
          tabIndex={deleteRevealed ? 0 : -1}
          onPress={remove}
          className="w-24 items-center justify-center bg-red-700 dark:bg-red-800"
        >
          <Text className="!text-white dark:!text-white">Delete</Text>
        </Pressable>
      )}
    >
      {content}
    </Swipeable>
  );
});
