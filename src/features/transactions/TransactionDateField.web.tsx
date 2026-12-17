import { useState } from 'react';
import { formatDate } from '@/lib/dates';
import { useSettingsStore } from '@/store/settingsStore';
import type { TransactionDateFieldProps } from '@/features/transactions/TransactionDateField';
import { maximumTransactionDate } from '@/features/transactions/schema';
import { useTheme } from '@/hooks/useTheme';

export function TransactionDateField({
  value,
  onChange,
  disabled,
  label = 'Date',
  maximumDate = maximumTransactionDate(),
}: TransactionDateFieldProps) {
  const [editing, setEditing] = useState(false);
  const format = useSettingsStore((s) => s.dateFormat);
  const { colors, isDark } = useTheme();
  return (
    <label
      style={{
        color: colors.text,
        display: 'grid',
        position: 'relative',
        background: colors.surface,
        border: '1px solid ' + colors.border,
        borderRadius: 12,
      }}
    >
      {!editing && (
        <span
          style={{
            position: 'absolute',
            inset: 0,
            display: 'flex',
            alignItems: 'center',
            paddingInline: 12,
            justifyContent: 'space-between',
            pointerEvents: 'none',
          }}
        >
          {formatDate(value, format)}
          <span aria-hidden>{'\u25be'}</span>
        </span>
      )}
      <input
        aria-label={label}
        type="date"
        onFocus={() => setEditing(true)}
        onBlur={() => setEditing(false)}
        value={formatDate(value, 'YMD', '-')}
        max={maximumDate ? formatDate(maximumDate, 'YMD', '-') : undefined}
        onChange={(event) => {
          if (event.currentTarget.value)
            onChange(new Date(event.currentTarget.value + 'T00:00:00'));
        }}
        disabled={disabled}
        style={{
          colorScheme: isDark ? 'dark' : 'light',
          background: colors.surface,
          color: colors.text,
          border: 0,
          opacity: editing ? 1 : 0,
          width: '100%',
          boxSizing: 'border-box',
          borderRadius: 12,
          padding: 12,
          font: 'inherit',
        }}
      />
    </label>
  );
}
