import type Ionicons from '@expo/vector-icons/Ionicons';
import { sql } from 'drizzle-orm';
import { check, unique, index, integer, sqliteTable, text } from 'drizzle-orm/sqlite-core';

const accountTypes = ['cash', 'bank', 'card', 'other'] as const;
const entryTypes = ['income', 'expense'] as const;

export type AccountType = (typeof accountTypes)[number];
export type CategoryType = (typeof entryTypes)[number];
export type TransactionType = CategoryType;

export const accounts = sqliteTable(
  'accounts',
  {
    id: text('id').primaryKey().notNull(),
    name: text('name').notNull(),
    type: text('type', { enum: accountTypes }).notNull(),
    currency: text('currency').notNull().default('USD'),
    initialBalance: integer('initial_balance').notNull().default(0),
    createdAt: integer('created_at').notNull().$defaultFn(Date.now),
    updatedAt: integer('updated_at').notNull().$defaultFn(Date.now),
  },
  (table) => [
    check(
      'accounts_balance_minor_units',
      sql`typeof(${table.initialBalance}) = 'integer' AND ${table.initialBalance} BETWEEN -9007199254740991 AND 9007199254740991`,
    ),
  ],
);

export const categories = sqliteTable('categories', {
  id: text('id').primaryKey().notNull(),
  name: text('name').notNull(),
  type: text('type', { enum: entryTypes }).notNull(),
  icon: text('icon').$type<keyof typeof Ionicons.glyphMap>().notNull(),
  color: text('color').notNull(),
  isDefault: integer('is_default', { mode: 'boolean' }).notNull().default(false),
  createdAt: integer('created_at').notNull().$defaultFn(Date.now),
});

export const transactions = sqliteTable(
  'transactions',
  {
    id: text('id').primaryKey().notNull(),
    type: text('type', { enum: entryTypes }).notNull(),
    amount: integer('amount').notNull(),
    categoryId: text('category_id')
      .notNull()
      .references(() => categories.id, { onDelete: 'restrict' }),
    accountId: text('account_id')
      .notNull()
      .references(() => accounts.id, { onDelete: 'restrict' }),
    date: integer('date').notNull(),
    note: text('note'),
    createdAt: integer('created_at').notNull().$defaultFn(Date.now),
    updatedAt: integer('updated_at').notNull().$defaultFn(Date.now),
  },
  (table) => [
    index('transactions_date_idx').on(table.date),
    index('transactions_category_id_idx').on(table.categoryId),
    index('transactions_account_id_idx').on(table.accountId),
    check(
      'transactions_positive_minor_units',
      sql`typeof(${table.amount}) = 'integer' AND ${table.amount} BETWEEN 1 AND 9007199254740991`,
    ),
  ],
);

export type Account = typeof accounts.$inferSelect;
export type NewAccount = typeof accounts.$inferInsert;
export type Category = typeof categories.$inferSelect;
export type NewCategory = typeof categories.$inferInsert;
export type Transaction = typeof transactions.$inferSelect;
export type NewTransaction = typeof transactions.$inferInsert;

export const budgets = sqliteTable(
  'budgets',
  {
    id: text('id').primaryKey().notNull(),
    categoryId: text('category_id').references(() => categories.id, { onDelete: 'cascade' }),
    amount: integer('amount').notNull(),
    currency: text('currency').notNull(),
    createdAt: integer('created_at').notNull().$defaultFn(Date.now),
    updatedAt: integer('updated_at').notNull().$defaultFn(Date.now),
  },
  (t) => [
    unique('budgets_category_currency').on(t.categoryId, t.currency),
    check(
      'budgets_positive_minor_units',
      sql`typeof(${t.amount}) = 'integer' AND ${t.amount} BETWEEN 1 AND 9007199254740991`,
    ),
  ],
);
export type Budget = typeof budgets.$inferSelect;
export type NewBudget = typeof budgets.$inferInsert;

export const appSettings = sqliteTable('app_settings', {
  key: text('key').primaryKey().notNull(),
  value: text('value').notNull(),
  updatedAt: integer('updated_at').notNull().$defaultFn(Date.now),
});
