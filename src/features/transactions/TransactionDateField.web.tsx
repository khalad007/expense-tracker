import type { TransactionDateFieldProps } from '@/features/transactions/TransactionDateField';
import { maximumTransactionDate } from '@/features/transactions/schema';
import { useTheme } from '@/hooks/useTheme';

function localDateInput(date: Date) {
  return [date.getFullYear(), date.getMonth() + 1, date.getDate()]
    .map((part, index) => String(part).padStart(index === 0 ? 4 : 2, '0'))
    .join('-');
}

export function TransactionDateField({
  value,
  onChange,
  disabled,
  label = 'Date',
  maximumDate = maximumTransactionDate(),
}: TransactionDateFieldProps) {
  const { colors, isDark } = useTheme();
  return (
    <input
      aria-label={label}
      type="date"
      value={localDateInput(value)}
      max={maximumDate ? localDateInput(maximumDate) : undefined}
      onChange={(event) => {
        if (event.currentTarget.value) onChange(new Date(event.currentTarget.value + 'T00:00:00'));
      }}
      disabled={disabled}
      style={{
        colorScheme: isDark ? 'dark' : 'light',
        background: colors.surface,
        color: colors.text,
        border: `1px solid ${colors.border}`,
        borderRadius: 12,
        padding: 12,
        font: 'inherit',
      }}
    />
  );
}
