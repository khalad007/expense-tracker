import type { Account, Category, Transaction, Budget, appSettings } from '@/db/schema';
import { z } from 'zod';
import { accountSchema } from '@/features/accounts/schema';
import { categorySchema } from '@/features/categories/schema';
import { settingsSchema } from '@/features/settings/settings';

const id = z
  .string()
  .min(1)
  .max(128)
  .regex(/^[a-zA-Z0-9_-]+$/);
const timestamp = z.int().min(-8640000000000000).max(8640000000000000);
const created = { id, createdAt: timestamp };
const dated = { ...created, updatedAt: timestamp };
const currency = accountSchema.shape.currency;
const tables = z.strictObject({
  schemaVersion: z.literal(1),
  appVersion: z.string().min(1).max(80),
  exportedAt: z.iso.datetime(),
  accounts: z
    .array(z.strictObject({ ...accountSchema.shape, ...dated, initialBalance: z.int() }))
    .min(1),
  categories: z
    .array(z.strictObject({ ...categorySchema.shape, ...created, isDefault: z.boolean() }))
    .min(1),
  transactions: z.array(
    z.strictObject({
      ...dated,
      type: categorySchema.shape.type,
      amount: z.int().positive(),
      categoryId: id,
      accountId: id,
      date: timestamp,
      note: z.string().max(200).nullable(),
    }),
  ),
  budgets: z.array(
    z.strictObject({ ...dated, categoryId: id.nullable(), amount: z.int().positive(), currency }),
  ),
  app_settings: z.array(
    z.strictObject({
      key: settingsSchema.keyof(),
      value: z.string().max(128),
      updatedAt: timestamp,
    }),
  ),
});
export type Backup = z.infer<typeof tables>;
export type Snapshot = {
  accounts: Account[];
  categories: Category[];
  transactions: Transaction[];
  budgets: Budget[];
  app_settings: (typeof appSettings.$inferSelect)[];
};

const schema = tables.superRefine((data, ctx) => {
  const issue = (message: string) => ctx.addIssue({ code: 'custom', message });
  const unique = (values: string[]) => {
    if (new Set(values).size !== values.length) issue('Duplicate key or name.');
  };
  for (const rows of [data.accounts, data.categories, data.transactions, data.budgets])
    unique(rows.map((r) => r.id));
  unique(data.accounts.map((a) => a.name.toLowerCase()));
  unique(data.categories.map((c) => JSON.stringify([c.type, c.name.toLowerCase()])));
  unique(data.budgets.map((b) => JSON.stringify([b.currency, b.categoryId])));
  unique(data.app_settings.map((s) => s.key));
  const accounts = new Set(data.accounts.map((a) => a.id));
  const currencies = new Set<string>(data.accounts.map((a) => a.currency));
  const types = new Map(data.categories.map((c) => [c.id, c.type]));
  if (
    data.transactions.some((t) => !accounts.has(t.accountId) || types.get(t.categoryId) !== t.type)
  )
    issue('Invalid transaction reference.');
  if (
    data.budgets.some(
      (b) =>
        !currencies.has(b.currency) ||
        (b.categoryId !== null && types.get(b.categoryId) !== 'expense'),
    )
  )
    issue('Invalid budget reference.');
  for (const { key, value } of data.app_settings) {
    if (
      !settingsSchema.shape[key].safeParse(value).success ||
      (key === 'defaultAccountId' && !accounts.has(value))
    )
      issue('Invalid preference.');
  }
});
export function validateBackup(input: unknown): Backup {
  try {
    const result = schema.safeParse(
      typeof input === 'string' ? JSON.parse(input.replace(/^\uFEFF/, '')) : input,
    );
    if (result.success) return result.data;
  } catch {
    /* Never include imported content in error messages. */
  }
  throw new Error('Invalid or unsupported backup. Choose a complete version 1 backup.');
}
export function serializeBackup(snapshot: Snapshot, appVersion: string, exportedAt: string) {
  return JSON.stringify(validateBackup({ ...snapshot, schemaVersion: 1, appVersion, exportedAt }));
}
