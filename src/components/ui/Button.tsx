import { ActivityIndicator, Pressable, Text, type PressableProps } from 'react-native';
import { useTheme } from '@/hooks/useTheme';

const variants = {
  primary: { button: 'bg-blue-700 dark:bg-blue-300', label: 'text-white dark:text-slate-950' },
  secondary: {
    button: 'border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-900',
    label: 'text-slate-900 dark:text-slate-50',
  },
  ghost: { button: 'bg-transparent', label: 'text-blue-700 dark:text-blue-300' },
};

type ButtonProps = Omit<PressableProps, 'children'> & {
  label: string;
  variant?: keyof typeof variants;
  loading?: boolean;
};

export function Button({
  label,
  variant = 'primary',
  loading = false,
  disabled = false,
  className = '',
  accessibilityState,
  ...props
}: ButtonProps) {
  const { colors, isDark } = useTheme();
  const unavailable = disabled || loading;
  const indicatorColors = {
    primary: isDark ? colors.background : colors.surface,
    secondary: colors.text,
    ghost: colors.primary,
  };
  return (
    <Pressable
      {...props}
      accessibilityRole="button"
      accessibilityLabel={props.accessibilityLabel ?? label}
      accessibilityState={{ ...accessibilityState, disabled: unavailable, busy: loading }}
      disabled={unavailable}
      className={`min-h-12 flex-row items-center justify-center gap-2 rounded-xl px-4 py-3 active:opacity-80 disabled:opacity-60 ${variants[variant].button} ${className}`}
    >
      {loading && <ActivityIndicator color={indicatorColors[variant]} />}
      <Text className={`text-base font-semibold ${variants[variant].label}`}>{label}</Text>
    </Pressable>
  );
}
