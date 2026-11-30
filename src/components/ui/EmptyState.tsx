import Ionicons from '@expo/vector-icons/Ionicons';
import type { ComponentProps } from 'react';
import { View } from 'react-native';
import { Text } from '@/components/ui/Text';
import { useTheme } from '@/hooks/useTheme';

type EmptyStateProps = {
  icon: ComponentProps<typeof Ionicons>['name'];
  title: string;
  description: string;
};

export function EmptyState({ icon, title, description }: EmptyStateProps) {
  const { colors } = useTheme();
  return (
    <View className="items-center gap-2 px-5 py-10">
      <View className="mb-2 h-14 w-14 items-center justify-center rounded-full bg-blue-50 dark:bg-slate-900">
        <Ionicons name={icon} size={26} color={colors.primary} />
      </View>
      <Text variant="subtitle" className="text-center">
        {title}
      </Text>
      <Text variant="muted" className="text-center">
        {description}
      </Text>
    </View>
  );
}
