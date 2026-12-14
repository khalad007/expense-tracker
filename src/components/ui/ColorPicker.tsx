import Ionicons from '@expo/vector-icons/Ionicons';
import { Pressable, View } from 'react-native';

export function ColorPicker({
  colors,
  value,
  onChange,
}: {
  colors: readonly string[];
  value: string;
  onChange: (color: string) => void;
}) {
  return (
    <View className="flex-row flex-wrap gap-2">
      {colors.map((color) => (
        <Pressable
          key={color}
          accessibilityRole="radio"
          accessibilityLabel={color}
          accessibilityState={{ checked: color === value }}
          onPress={() => onChange(color)}
          className="h-11 w-11 items-center justify-center rounded-full border border-slate-200 dark:border-slate-700"
          style={{ backgroundColor: color }}
        >
          {color === value && <Ionicons name="checkmark-circle" size={24} color="white" />}
        </Pressable>
      ))}
    </View>
  );
}
