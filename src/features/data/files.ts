import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { getDocumentAsync } from 'expo-document-picker';
import { Platform } from 'react-native';
import { CsvError, CSV_LIMIT } from '@/features/data/csvImport';

type Kind = 'csv' | 'json';
const mime = { csv: 'text/csv', json: 'application/json' };
export async function shareText(kind: Kind, text: string) {
  const name = (kind === 'csv' ? 'transactions' : 'expense-backup') + '-' + Date.now() + '.' + kind;
  if (Platform.OS === 'web') {
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob([text], { type: mime[kind] + ';charset=utf-8' }));
    link.download = name;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 30000);
    return 'Download requested.';
  }
  if (!(await Sharing.isAvailableAsync())) return 'Sharing is unavailable on this device.';
  const file = new File(Paths.cache, name);
  file.create();
  await file.write(text);
  await Sharing.shareAsync(file.uri, {
    mimeType: mime[kind],
    UTI: kind === 'csv' ? 'public.comma-separated-values-text' : 'public.json',
  });
  return 'Share sheet closed.';
}
export async function pickText(kind: Kind) {
  const result = await getDocumentAsync({
    type: Platform.OS === 'web' ? '.' + kind : '*/*',
    copyToCacheDirectory: true,
    base64: false,
  });
  if (result.canceled) return null;
  const asset = result.assets[0];
  const file = Platform.OS === 'web' ? asset.file : new File(asset.uri);
  if (!file) throw new Error('Could not open the file.');
  const limit = kind === 'csv' ? CSV_LIMIT : 50 * 1024 * 1024;
  if (file.size > limit)
    throw kind === 'csv' ? new CsvError('CSV exceeds 5 MB.') : new Error('Backup exceeds 50 MB.');
  return file.text();
}
