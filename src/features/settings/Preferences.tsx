import { useState } from 'react';
import { View } from 'react-native';
import { Card, FilterChip, ListItem, SectionTitle, SegmentedControl } from '@/components/ui';
import { ItemIcon, ManageError } from '@/features/management/ManagementUI';
import { useAccounts } from '@/features/accounts/hooks';
import { CURRENCIES } from '@/features/accounts/schema';
import { useSettings, useSetSetting } from '@/features/settings/hooks';
import { settingsSchema } from '@/features/settings/settings';
import type { IconName } from '@/constants/icons';
import { formatDate } from '@/lib/dates';

function Preference<T extends string>({
  title,
  icon,
  options,
  value,
  save,
}: {
  title: string;
  icon: IconName;
  options: readonly { label: string; value: T }[];
  value: T;
  save: (value: T) => void;
}) {
  const [open, setOpen] = useState(false);
  return (
    <View>
      <ListItem
        title={title}
        subtitle={options.find((o) => o.value === value)?.label}
        icon={<ItemIcon icon={icon} />}
        onPress={() => setOpen(!open)}
      />
      {open && (
        <View className="flex-row flex-wrap gap-2 pb-3">
          {options.map((o) => (
            <FilterChip
              key={o.value}
              label={o.label}
              selected={value === o.value}
              onPress={() => {
                setOpen(false);
                save(o.value);
              }}
            />
          ))}
        </View>
      )}
    </View>
  );
}
export function Preferences() {
  const settings = useSettings();
  const change = useSetSetting();
  const accounts = useAccounts();
  return (
    <>
      <SectionTitle>Appearance</SectionTitle>
      <Card className="gap-3">
        <SectionTitle>Theme</SectionTitle>
        <SegmentedControl
          value={settings.themeMode}
          options={[
            { value: 'system', label: 'System' },
            { value: 'light', label: 'Light' },
            { value: 'dark', label: 'Dark' },
          ]}
          onChange={(value) => change.mutate({ key: 'themeMode', value })}
        />
      </Card>
      <SectionTitle>Preferences</SectionTitle>
      <Card>
        <Preference
          title="Default currency"
          icon="cash-outline"
          value={settings.defaultCurrency}
          options={CURRENCIES.map((value) => ({ label: value, value }))}
          save={(value) => change.mutate({ key: 'defaultCurrency', value })}
        />
        <Preference
          title="Default account"
          icon="wallet-outline"
          value={settings.defaultAccountId ?? ''}
          options={[
            { value: '', label: 'First account' },
            ...(accounts.data ?? []).map((a) => ({
              value: a.id,
              label: a.name + ' · ' + a.currency,
            })),
          ]}
          save={(value) => change.mutate({ key: 'defaultAccountId', value: value || null })}
        />
        <Preference
          title="First day of week"
          icon="calendar-outline"
          value={settings.firstDayOfWeek}
          options={[
            { value: 'monday', label: 'Monday' },
            { value: 'sunday', label: 'Sunday' },
          ]}
          save={(value) => change.mutate({ key: 'firstDayOfWeek', value })}
        />
        <Preference
          title="Date format"
          icon="today-outline"
          value={settings.dateFormat}
          options={settingsSchema.shape.dateFormat.options.map((value) => ({
            value,
            label: value + ' · ' + formatDate(new Date(2026, 10, 23), value),
          }))}
          save={(value) => change.mutate({ key: 'dateFormat', value })}
        />
        {change.isError && <ManageError message="Could not save this preference." />}
      </Card>
    </>
  );
}
