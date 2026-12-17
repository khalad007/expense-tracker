import { CsvError } from '@/features/data/csvImport';
import { useState } from 'react';
import { Button, Card, FormField, SegmentedControl, Text } from '@/components/ui';
import { ManageForm, ManageHeader, ManageError } from '@/features/management/ManagementUI';
import { pickText } from '@/features/data/files';
import { beforeWrite, useRefreshData } from '@/features/data/hooks';
import { previewImport, importCsv } from '@/features/data/repository';
import { useSettings } from '@/features/settings/hooks';
import { settingsSchema } from '@/features/settings/settings';
import { columns } from '@/features/data/csv';
import type { DateFormat } from '@/lib/dates';

export default function ImportScreen() {
  const settings = useSettings();
  const [format, setFormat] = useState(settings.dateFormat);
  const [source, setSource] = useState('');
  const [preview, setPreview] = useState<Awaited<ReturnType<typeof previewImport>>>();
  const [missing, setMissing] = useState<'create' | 'skip'>('skip');
  const [duplicates, setDuplicates] = useState<'skip' | 'allow'>('skip');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [summary, setSummary] = useState('');
  const refresh = useRefreshData();
  async function load(order: DateFormat, text?: string) {
    setBusy(true);
    setError('');
    setSummary('');
    try {
      const data = text ?? (await pickText('csv'));
      if (data === null) return;
      if (text === undefined) {
        setDuplicates('skip');
        setMissing('skip');
      }
      setFormat(order);
      setSource(data);
      setPreview(undefined);
      await beforeWrite();
      setPreview(await previewImport(data, order));
    } catch (cause) {
      setPreview(undefined);
      setError(
        cause instanceof CsvError
          ? cause.message
          : 'Could not read CSV. Check the file and try again.',
      );
    } finally {
      setBusy(false);
    }
  }
  async function run() {
    setBusy(true);
    setError('');
    try {
      await beforeWrite();
      const result = await importCsv(source, {
        format,
        createMissing: missing === 'create',
        skipDuplicates: duplicates === 'skip',
      });
      setPreview(undefined);
      setSource('');
      setSummary(
        'Imported ' +
          result.imported +
          ' · Skipped ' +
          result.skipped +
          ' · Failed ' +
          result.failed,
      );
      try {
        await refresh(false);
      } catch {
        setError('Import saved. Reopen the app to refresh the display.');
      }
    } catch {
      setError('Import failed. No rows were added.');
    } finally {
      setBusy(false);
    }
  }
  return (
    <ManageForm>
      <ManageHeader title="Import transactions" fallback="/settings" />
      <Text variant="muted">
        UTF-8 CSV · Up to 5 MB and 10,000 rows. Use this column order with a header.
      </Text>
      <Text>{columns.join(', ')}</Text>
      <Button label="Choose CSV" loading={busy} onPress={() => load(format)} />
      <FormField label="Date order">
        <SegmentedControl
          disabled={busy}
          options={settingsSchema.shape.dateFormat.options.map((value) => ({
            value,
            label: value,
          }))}
          value={format}
          onChange={(v) => (source ? void load(v, source) : setFormat(v))}
        />
        <Text variant="caption">ISO dates (YYYY-MM-DD) are always recognized.</Text>
      </FormField>
      <ManageError message={error} />
      {!!summary && (
        <Card>
          <Text accessibilityLiveRegion="polite">{summary}</Text>
        </Card>
      )}
      {preview && (
        <>
          <Card className="gap-2">
            <Text variant="subtitle">
              {preview.valid.length} valid · {preview.errors.length} invalid
            </Text>
            {preview.errors.slice(0, 5).map((e) => (
              <Text key={e.row} variant="muted">
                Row {e.row} · {e.reason}
              </Text>
            ))}
            <Text>{preview.valid.filter((v) => v.duplicate).length} likely duplicates</Text>
            <Text>New categories · {preview.categories.join(', ') || 'None'}</Text>
            <Text>New accounts · {preview.accounts.join(', ') || 'None'}</Text>
          </Card>
          <FormField label="Unknown categories and accounts">
            <SegmentedControl
              disabled={busy}
              options={[
                { value: 'create', label: 'Create automatically' },
                { value: 'skip', label: 'Skip those rows' },
              ]}
              value={missing}
              onChange={setMissing}
            />
          </FormField>
          <FormField label="Duplicates">
            <SegmentedControl
              disabled={busy}
              options={[
                { value: 'skip', label: 'Skip duplicates' },
                { value: 'allow', label: 'Import anyway' },
              ]}
              value={duplicates}
              onChange={setDuplicates}
            />
          </FormField>
          <Text variant="muted">
            Invalid rows are excluded and counted as failed. All selected rows are saved together.
          </Text>
          <Button
            label="Import transactions"
            disabled={!preview.valid.length}
            loading={busy}
            onPress={run}
          />
        </>
      )}
    </ManageForm>
  );
}
