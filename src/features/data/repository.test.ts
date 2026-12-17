import { readFileSync, readdirSync } from 'node:fs';
import { drizzle } from 'drizzle-orm/node-sqlite';
import { seedRows } from '@/db/seed';
import { getDatabase } from '@/db/client';
import {
  backupDatabase,
  restoreDatabase,
  deleteAllData,
  importCsv,
} from '@/features/data/repository';
import { validateBackup } from '@/features/data/backup';
import { set } from '@/features/settings/repository';
import { columns } from '@/features/data/csv';

jest.mock('@/db/client', () => ({ getDatabase: () => mockDb }));
jest.mock('expo-crypto', () => ({
  randomUUID: () => jest.requireActual('node:crypto').randomUUID(),
}));
const mockDb = drizzle(':memory:');
const db = mockDb.$client;
const options = { format: 'YMD' as const, createMissing: true, skipDuplicates: true };
const csv = columns.join(',') + '\n2024-01-01,expense,10,EUR,New,Bank,note';
beforeAll(() => {
  db.exec('pragma foreign_keys=on');
  for (const file of readdirSync('drizzle', { withFileTypes: true })
    .filter((f) => f.isDirectory())
    .map((f) => f.name)
    .sort())
    db.exec(readFileSync('drizzle/' + file + '/migration.sql', 'utf8'));
  getDatabase().transaction(seedRows);
});
afterAll(() => db.close());
test('bulk data changes and forced mid-restore and import failures roll back', async () => {
  await set('themeMode', 'dark');
  const original = validateBackup(await backupDatabase('1'));
  expect(await importCsv(csv, { ...options, createMissing: false })).toMatchObject({ skipped: 1 });
  db.exec(
    "create trigger fail before insert on transactions begin select raise(abort,'forced failure'); end;",
  );
  await expect(importCsv(csv, options)).rejects.toThrow();
  expect(validateBackup(await backupDatabase('1')).accounts).toEqual(original.accounts);
  db.exec('drop trigger fail');
  expect(await importCsv(csv, options)).toEqual({ imported: 1, failed: 0, skipped: 0 });
  expect(await importCsv(csv, options)).toMatchObject({ skipped: 1 });
  expect(await importCsv(csv, { ...options, skipDuplicates: false })).toMatchObject({
    imported: 1,
  });
  const saved = validateBackup(await backupDatabase('1'));
  await deleteAllData();
  const reset = validateBackup(await backupDatabase('1'));
  expect(reset.accounts).toHaveLength(1);
  expect(reset.categories).toHaveLength(11);
  expect(reset.app_settings).toEqual([]);
  db.exec(
    "create trigger fail before insert on transactions begin select raise(abort,'forced failure'); end;",
  );
  await expect(restoreDatabase(saved)).rejects.toThrow();
  expect(validateBackup(await backupDatabase('1'))).toEqual({
    ...reset,
    exportedAt: expect.any(String),
  });
  db.exec('drop trigger fail');
  await restoreDatabase(saved);
  expect(validateBackup(await backupDatabase('1'))).toEqual({
    ...saved,
    exportedAt: expect.any(String),
  });
});
