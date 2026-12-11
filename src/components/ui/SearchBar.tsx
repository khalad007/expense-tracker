import Ionicons from '@expo/vector-icons/Ionicons';
import { Pressable, TextInput, View } from 'react-native';

import { useTheme } from '@/hooks/useTheme';

type SearchBarProps = {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  onClear: () => void;
};

export function SearchBar({ label, value, onChangeText, onClear }: SearchBarProps) {
  const { colors } = useTheme();
  return (
    <View className="min-h-12 flex-row items-center gap-2 rounded-xl border border-slate-200 bg-white pl-3 dark:border-slate-700 dark:bg-slate-900">
      <Ionicons name="search" color={colors.mutedText} size={20} />
      <TextInput
        accessibilityLabel={label}
        placeholder={label}
        value={value}
        onChangeText={onChangeText}
        placeholderTextColor={colors.mutedText}
        autoCorrect={false}
        returnKeyType="search"
        className="min-w-0 flex-1 py-2 pr-2 text-base text-slate-900 dark:text-slate-50"
      />
      {value.length > 0 && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Clear search"
          onPress={onClear}
          className="h-11 w-11 items-center justify-center"
        >
          <Ionicons name="close-circle" color={colors.mutedText} size={20} />
        </Pressable>
      )}
    </View>
  );
}
