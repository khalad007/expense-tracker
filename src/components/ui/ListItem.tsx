import Ionicons from '@expo/vector-icons/Ionicons';
import type { ReactNode } from 'react';
import { Pressable, View } from 'react-native';
import { Text } from '@/components/ui/Text';
import { useTheme } from '@/hooks/useTheme';

type Props = {
  icon: ReactNode;
  title: string;
  subtitle?: string;
  right?: ReactNode;
  chevron?: boolean;
  onPress: () => void;
};
export function ListItem({ icon, title, subtitle, right, chevron = true, onPress }: Props) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      className="min-h-16 flex-row items-center gap-3 rounded-xl px-2 py-2 active:bg-slate-100 dark:active:bg-slate-800"
    >
      {icon}
      <View className="min-w-0 flex-1 gap-1">
        <Text numberOfLines={1} className="font-semibold">
          {title}
        </Text>
        {subtitle && <Text variant="caption">{subtitle}</Text>}
      </View>
      {right}
      {chevron && <Ionicons name="chevron-forward" size={17} color={colors.mutedText} />}
    </Pressable>
  );
}
