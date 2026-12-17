import { maximumTransactionDate } from '@/features/transactions/schema';
import { randomUUID } from 'expo-crypto';
import { getDatabase, type LedgerTransaction } from '@/db/client';
import {
  accounts,
  appSettings,
  budgets,
  categories,
  transactions,
  type NewTransaction,
  type NewAccount,
  type NewCategory,
} from '@/db/schema';
import { seedRows } from '@/db/seed';
import { validateBackup, serializeBackup } from '@/features/data/backup';
import { previewCsv, categoryKey } from '@/features/data/csvImport';
import type { DateFormat } from '@/lib/dates';

const immediate = { behavior: 'immediate' } as const;
function ledger(tx: LedgerTransaction) {
  return {
    accounts: tx.select().from(accounts).all(),
    categories: tx.select().from(categories).all(),
    transactions: tx.select().from(transactions).all(),
  };
}
function clear(tx: LedgerTransaction) {
  tx.delete(appSettings).run();
  tx.delete(transactions).run();
  tx.delete(budgets).run();
  tx.delete(categories).run();
  tx.delete(accounts).run();
}
// Stay below SQLite's variable limit and reduce synchronous bridge calls.
function batches<T>(rows: T[], insert: (chunk: T[]) => void) {
  for (let i = 0; i < rows.length; i += 80) insert(rows.slice(i, i + 80));
}
export async function backupDatabase(version: string) {
  const snapshot = getDatabase().transaction((tx) => ({
    ...ledger(tx),
    budgets: tx.select().from(budgets).all(),
    app_settings: tx.select().from(appSettings).all(),
  }));
  return serializeBackup(snapshot, version, new Date().toISOString());
}
export async function restoreDatabase(input: unknown) {
  const data = validateBackup(input);
  getDatabase().transaction((tx) => {
    clear(tx);
    batches(data.accounts, (chunk) => tx.insert(accounts).values(chunk).run());
    batches(data.categories, (chunk) => tx.insert(categories).values(chunk).run());
    batches(data.transactions, (chunk) => tx.insert(transactions).values(chunk).run());
    batches(data.budgets, (chunk) => tx.insert(budgets).values(chunk).run());
    batches(data.app_settings, (chunk) => tx.insert(appSettings).values(chunk).run());
  }, immediate);
}
export async function deleteAllData() {
  getDatabase().transaction((tx) => {
    clear(tx);
    seedRows(tx);
  }, immediate);
}
export async function previewImport(text: string, format: DateFormat) {
  return previewCsv(text, format, getDatabase().transaction(ledger), maximumTransactionDate());
}
export type ImportOptions = { format: DateFormat; createMissing: boolean; skipDuplicates: boolean };
export async function importCsv(
  text: string,
  { format, createMissing, skipDuplicates }: ImportOptions,
) {
  return getDatabase().transaction((tx) => {
    const current = ledger(tx);
    const { valid, errors } = previewCsv(text, format, current, maximumTransactionDate());
    const accountIds = new Map(current.accounts.map((a) => [a.name.toLowerCase(), a.id]));
    const categoryIds = new Map(current.categories.map((c) => [categoryKey(c.type, c.name), c.id]));
    const newAccounts: NewAccount[] = [],
      newCategories: NewCategory[] = [],
      entries: NewTransaction[] = [];
    for (const { data, unknown, duplicate } of valid) {
      if ((skipDuplicates && duplicate) || (!createMissing && unknown)) continue;
      const { account, category, currency, ...entry } = data;
      const key = account.toLowerCase(),
        cat = categoryKey(entry.type, category);
      let accountId = accountIds.get(key),
        categoryId = categoryIds.get(cat);
      if (!accountId) {
        accountId = randomUUID();
        accountIds.set(key, accountId);
        newAccounts.push({ id: accountId, name: account, type: 'other', currency });
      }
      if (!categoryId) {
        categoryId = randomUUID();
        categoryIds.set(cat, categoryId);
        newCategories.push({
          id: categoryId,
          name: category,
          type: entry.type,
          color: '#64748b',
          icon: 'pricetag-outline',
        });
      }
      entries.push({ ...entry, id: randomUUID(), accountId, categoryId });
    }
    batches(newAccounts, (chunk) => tx.insert(accounts).values(chunk).run());
    batches(newCategories, (chunk) => tx.insert(categories).values(chunk).run());
    batches(entries, (chunk) => tx.insert(transactions).values(chunk).run());
    return {
      imported: entries.length,
      skipped: valid.length - entries.length,
      failed: errors.length,
    };
  }, immediate);
}
