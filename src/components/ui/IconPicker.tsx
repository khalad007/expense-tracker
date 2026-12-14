import Ionicons from '@expo/vector-icons/Ionicons';
import { Pressable, View } from 'react-native';
import type { IconName } from '@/constants/icons';
import { useTheme } from '@/hooks/useTheme';

export function IconPicker({
  icons,
  value,
  onChange,
}: {
  icons: readonly IconName[];
  value: IconName;
  onChange: (icon: IconName) => void;
}) {
  const { colors } = useTheme();
  return (
    <View className="flex-row flex-wrap gap-2">
      {icons.map((icon) => (
        <Pressable
          key={icon}
          accessibilityRole="radio"
          accessibilityLabel={icon.replace(/-outline$/, '').replaceAll('-', ' ')}
          accessibilityState={{ checked: icon === value }}
          onPress={() => onChange(icon)}
          className={`h-12 w-12 items-center justify-center rounded-xl border ${icon === value ? 'border-blue-600 bg-blue-100 dark:border-blue-300 dark:bg-blue-950' : 'border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-900'}`}
        >
          <Ionicons name={icon} size={23} color={icon === value ? colors.primary : colors.text} />
        </Pressable>
      ))}
    </View>
  );
}
