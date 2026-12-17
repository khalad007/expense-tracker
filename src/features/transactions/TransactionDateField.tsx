import { useSettingsStore } from '@/store/settingsStore';
import { formatDate } from '@/lib/dates';
import DateTimePicker, { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { useState } from 'react';
import { Keyboard, Platform } from 'react-native';

import { Button } from '@/components/ui';
import { maximumTransactionDate } from '@/features/transactions/schema';
import { useTheme } from '@/hooks/useTheme';

export type TransactionDateFieldProps = {
  value: Date;
  onChange: (date: Date) => void;
  disabled: boolean;
  label?: string;
  maximumDate?: Date | null;
};

export function TransactionDateField({
  value,
  onChange,
  disabled,
  label = 'Date',
  maximumDate = maximumTransactionDate(),
}: TransactionDateFieldProps) {
  const format = useSettingsStore((s) => s.dateFormat);
  const [open, setOpen] = useState(false);
  const { isDark } = useTheme();
  const options = {
    value,
    maximumDate: maximumDate ?? undefined,
    mode: 'date' as const,
    onValueChange: (_event: unknown, date: Date) => onChange(date),
  };

  return (
    <>
      <Button
        variant="secondary"
        disabled={disabled}
        label={open ? 'Done' : formatDate(value, format)}
        accessibilityLabel={open ? 'Done selecting date' : `${label}, ${formatDate(value, format)}`}
        onPress={() => {
          Keyboard.dismiss();
          if (Platform.OS === 'android') {
            DateTimePickerAndroid.open(options);
          } else {
            setOpen(!open);
          }
        }}
      />
      {open && (
        <DateTimePicker
          {...options}
          display="inline"
          themeVariant={isDark ? 'dark' : 'light'}
          disabled={disabled}
        />
      )}
    </>
  );
}
