import { useSettingsStore } from '@/store/settingsStore';
import { formatDate } from '@/lib/dates';
import { useState } from 'react';
import { Modal, ScrollView, View } from 'react-native';
import { Button, Card, FilterChip, FormField, SectionTitle, Text } from '@/components/ui';
import { TransactionDateField } from '@/features/transactions/TransactionDateField';
import { endOfDay, startOfDay, type DateRange } from '@/lib/dates';
import type { StatsPreset } from '@/store/statsStore';

const presets = [
  ['month', 'This month'],
  ['lastMonth', 'Last month'],
  ['3months', '3 months'],
  ['6months', '6 months'],
  ['year', 'This year'],
] as const;

function CustomRange({
  range,
  onApply,
  onClose,
}: {
  range: DateRange;
  onApply: (range: DateRange) => void;
  onClose: () => void;
}) {
  const [from, setFrom] = useState(new Date(range.dateFrom));
  const [to, setTo] = useState(new Date(range.dateTo));
  const invalid = startOfDay(from) > endOfDay(to);
  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose}>
      <View className="flex-1 justify-center bg-black/50 p-5">
        <Card accessibilityViewIsModal className="mx-auto max-h-[86%] w-full max-w-lg gap-3">
          <SectionTitle>Custom date range</SectionTitle>
          <ScrollView className="shrink" contentContainerClassName="gap-3">
            <FormField label="From">
              <TransactionDateField
                value={from}
                onChange={setFrom}
                disabled={false}
                label="From date"
                maximumDate={null}
              />
            </FormField>
            <FormField
              label="To"
              error={invalid ? 'The To date must be on or after the From date.' : undefined}
            >
              <TransactionDateField
                value={to}
                onChange={setTo}
                disabled={false}
                label="To date"
                maximumDate={null}
              />
            </FormField>
          </ScrollView>
          <Button
            label="Apply range"
            disabled={invalid}
            onPress={() =>
              onApply({ dateFrom: startOfDay(from).getTime(), dateTo: endOfDay(to).getTime() })
            }
          />
          <Button label="Cancel" variant="secondary" onPress={onClose} />
        </Card>
      </View>
    </Modal>
  );
}

export function RangeSelector({
  value,
  range,
  onPreset,
  onCustom,
}: {
  value: StatsPreset | 'custom';
  range: DateRange;
  onPreset: (preset: StatsPreset) => void;
  onCustom: (range: DateRange) => void;
}) {
  const format = useSettingsStore((s) => s.dateFormat);
  const [open, setOpen] = useState(false);
  return (
    <View className="gap-1">
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerClassName="gap-2"
      >
        {presets.map(([preset, label]) => (
          <FilterChip
            key={preset}
            label={label}
            selected={value === preset}
            onPress={() => onPreset(preset)}
          />
        ))}
        <FilterChip label="Custom" selected={value === 'custom'} onPress={() => setOpen(true)} />
      </ScrollView>
      <Text variant="caption">
        {formatDate(new Date(range.dateFrom), format)} –{' '}
        {formatDate(new Date(range.dateTo), format)}
      </Text>
      {open && (
        <CustomRange
          range={range}
          onClose={() => setOpen(false)}
          onApply={(next) => {
            onCustom(next);
            setOpen(false);
          }}
        />
      )}
    </View>
  );
}
