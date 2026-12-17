import { useState } from 'react';
import { Alert, Platform, ActivityIndicator } from 'react-native';
import { router } from 'expo-router';
import Constants from 'expo-constants';
import { Button, Card, ListItem, SectionTitle, Text } from '@/components/ui';
import { ItemIcon, ManageInput } from '@/features/management/ManagementUI';
import { backupDatabase, restoreDatabase, deleteAllData } from '@/features/data/repository';
import { pickText, shareText } from '@/features/data/files';
import { validateBackup } from '@/features/data/backup';
import { beforeWrite, useRefreshData } from '@/features/data/hooks';
import { useTheme } from '@/hooks/useTheme';

const version = Constants.expoConfig?.version ?? 'unknown';
async function confirmAction(title: string, message: string, label: string) {
  if (Platform.OS === 'web') return window.confirm(title + '\n' + message);
  return new Promise<boolean>((resolve) =>
    Alert.alert(
      title,
      message,
      [
        { text: 'Cancel', style: 'cancel', onPress: () => resolve(false) },
        { text: label, style: 'destructive', onPress: () => resolve(true) },
      ],
      { cancelable: true, onDismiss: () => resolve(false) },
    ),
  );
}
export function DataSettings() {
  const { colors } = useTheme();
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [confirmation, setConfirmation] = useState<string | null>(null);
  const refresh = useRefreshData();
  async function perform(work: () => Promise<string>, failure: string) {
    if (busy) return;
    setBusy(true);
    setNotice('');
    try {
      setNotice(await work());
    } catch {
      setNotice(failure);
    } finally {
      setBusy(false);
    }
  }
  async function replace(work: () => Promise<void>, success: string) {
    await beforeWrite();
    await work();
    setConfirmation(null);
    try {
      await refresh(true);
      return success;
    } catch {
      return success + ' Reopen the app to refresh the display.';
    }
  }
  function restore() {
    void perform(async () => {
      const file = await pickText('json');
      if (file === null) return '';
      const backup = validateBackup(file);
      const summary = [
        backup.accounts.length + ' accounts',
        backup.categories.length + ' categories',
        backup.transactions.length + ' transactions',
        backup.budgets.length + ' budgets',
        backup.app_settings.length + ' preferences',
      ].join(', ');
      const approved = await confirmAction(
        'Replace all current data?',
        summary + '. This permanently replaces everything on this device, including preferences.',
        'Replace all',
      );
      return approved ? replace(() => restoreDatabase(backup), 'Backup restored.') : '';
    }, 'Cannot restore this file. Choose a complete version 1 JSON backup up to 50 MB.');
  }
  async function startDelete() {
    if (busy) return;
    const approved = await confirmAction(
      'Delete all data?',
      'All accounts, categories, transactions, budgets and preferences will be removed. This cannot be undone.',
      'Continue',
    );
    if (approved) {
      setNotice('');
      setConfirmation('');
    }
  }
  return (
    <>
      <SectionTitle>Data</SectionTitle>
      <Card className="gap-2" pointerEvents={busy ? 'none' : 'auto'}>
        <ListItem
          icon={<ItemIcon icon="download-outline" />}
          title="Export transactions (CSV)"
          onPress={() => router.push('/settings/export')}
        />
        <ListItem
          icon={<ItemIcon icon="cloud-upload-outline" />}
          title="Import transactions (CSV)"
          onPress={() => router.push('/settings/import')}
        />
        <ListItem
          icon={<ItemIcon icon="save-outline" />}
          title="Backup database"
          subtitle="Unencrypted JSON · Keep this file private"
          onPress={() =>
            void perform(
              async () => shareText('json', await backupDatabase(version)),
              'Could not create or share a backup.',
            )
          }
        />
        <ListItem
          icon={<ItemIcon icon="refresh-outline" />}
          title="Restore database"
          subtitle="Replaces all current data"
          onPress={restore}
        />
        {busy && <ActivityIndicator color={colors.primary} />}
        {!!notice && <Text accessibilityLiveRegion="polite">{notice}</Text>}
      </Card>
      <SectionTitle>Danger zone</SectionTitle>
      <Card className="gap-3">
        {confirmation === null ? (
          <ListItem
            icon={<ItemIcon icon="trash-outline" color={colors.expense} />}
            title="Delete all data"
            onPress={startDelete}
          />
        ) : (
          <>
            <Text>Type DELETE to permanently erase all data and reset preferences.</Text>
            <ManageInput
              accessibilityLabel="Confirm deletion"
              value={confirmation}
              onChangeText={setConfirmation}
              autoCorrect={false}
              autoCapitalize="characters"
            />
            <Button
              label="Permanently delete"
              loading={busy}
              disabled={confirmation !== 'DELETE'}
              className="!bg-red-700 dark:!bg-red-300"
              onPress={() =>
                void perform(
                  () => replace(deleteAllData, 'All data deleted. Defaults restored.'),
                  'Could not delete data. No changes were saved.',
                )
              }
            />
            <Button
              label="Cancel"
              variant="secondary"
              disabled={busy}
              onPress={() => setConfirmation(null)}
            />
          </>
        )}
      </Card>
      <SectionTitle>About</SectionTitle>
      <Card className="gap-2">
        <Text>Expense Tracker · Version {version}</Text>
        <Text variant="muted">Data is stored only on this device.</Text>
      </Card>
    </>
  );
}
