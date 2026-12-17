import { useState } from 'react';
import { View } from 'react-native';
import { Button, FilterChip, FormField, Text } from '@/components/ui';
import { ManageForm, ManageHeader } from '@/features/management/ManagementUI';
import { TransactionDateField } from '@/features/transactions/TransactionDateField';
import { getFiltered } from '@/features/transactions/repository';
import { getDateRangeForPreset, startOfDay, endOfDay, startOfMonth } from '@/lib/dates';
import { serializeTransactionsToCsv } from '@/features/data/csv';
import { shareText } from '@/features/data/files';

const choices = [
  ['all', 'All time'],
  ['month', 'This month'],
  ['lastMonth', 'Last month'],
  ['custom', 'Custom'],
] as const;
export default function ExportScreen() {
  const [range, setRange] = useState<(typeof choices)[number][0]>('all');
  const [from, setFrom] = useState(startOfMonth(new Date()));
  const [to, setTo] = useState(new Date());
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  async function run() {
    setBusy(true);
    setNotice('');
    try {
      const filters =
        range === 'custom'
          ? { dateFrom: startOfDay(from).getTime(), dateTo: endOfDay(to).getTime() }
          : getDateRangeForPreset(range);
      const rows = await getFiltered(filters);
      setNotice(
        rows.length
          ? await shareText('csv', serializeTransactionsToCsv(rows))
          : 'No transactions in this range.',
      );
    } catch {
      setNotice('Export failed. Check file access and try again.');
    } finally {
      setBusy(false);
    }
  }
  return (
    <ManageForm>
      <ManageHeader title="Export transactions" fallback="/settings" />
      <FormField label="Date range">
        <View className="flex-row flex-wrap gap-2">
          {choices.map(([key, label]) => (
            <FilterChip
              key={key}
              label={label}
              selected={range === key}
              onPress={() => {
                setRange(key);
                setNotice('');
              }}
            />
          ))}
        </View>
      </FormField>
      {range === 'custom' && (
        <>
          <FormField label="From">
            <TransactionDateField
              label="From"
              value={from}
              onChange={setFrom}
              disabled={busy}
              maximumDate={null}
            />
          </FormField>
          <FormField
            label="To"
            error={
              startOfDay(from) > endOfDay(to) ? 'End date must follow the start date.' : undefined
            }
          >
            <TransactionDateField
              label="To"
              value={to}
              onChange={setTo}
              disabled={busy}
              maximumDate={null}
            />
          </FormField>
        </>
      )}
      <Text variant="muted">
        CSV includes transaction notes, account names and amounts. Share only with trusted
        recipients.
      </Text>
      <Button
        label="Export CSV"
        onPress={run}
        loading={busy}
        disabled={range === 'custom' && startOfDay(from) > endOfDay(to)}
      />
      <Text accessibilityLiveRegion="polite">{notice}</Text>
    </ManageForm>
  );
}
