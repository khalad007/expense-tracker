import Ionicons from '@expo/vector-icons/Ionicons';
import { View } from 'react-native';
import { Card } from '@/components/ui/Card';
import { Text } from '@/components/ui/Text';
import type { IconName } from '@/constants/icons';

export function StatCard({
  label,
  value,
  icon,
  tint,
  children,
}: {
  label: string;
  value: string;
  icon: IconName;
  tint: string;
  children?: React.ReactNode;
}) {
  return (
    <Card className="min-w-0 flex-1 gap-2">
      <View className="flex-row items-center gap-1">
        <Ionicons name={icon} size={16} color={tint} />
        <Text variant="caption">{label}</Text>
      </View>
      <Text className="font-bold" style={{ color: tint }}>
        {value}
      </Text>
      {children}
    </Card>
  );
}
