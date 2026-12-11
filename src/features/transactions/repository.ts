import { and, desc, eq, gte, lte, or, sql } from 'drizzle-orm';
import { randomUUID } from 'expo-crypto';

import { getDatabase } from '@/db/client';
import {
  accounts,
  categories,
  transactions,
  type NewTransaction,
  type TransactionType,
} from '@/db/schema';

export type CreateTransaction = Omit<NewTransaction, 'id' | 'createdAt' | 'updatedAt'>;
export type UpdateTransaction = Partial<CreateTransaction>;

export type TransactionFilters = {
  search?: string;
  type?: 'all' | TransactionType;
  categoryId?: string;
  accountId?: string;
  dateFrom?: number;
  dateTo?: number;
};

export type TransactionDateRange = {
  startDate?: number;
  endDate?: number;
};

function selectWithDetails() {
  return getDatabase()
    .select({ transaction: transactions, category: categories, account: accounts })
    .from(transactions)
    .innerJoin(categories, eq(transactions.categoryId, categories.id))
    .innerJoin(accounts, eq(transactions.accountId, accounts.id));
}

export async function getAll() {
  return getFiltered();
}

export async function getFiltered({
  search,
  type,
  categoryId,
  accountId,
  dateFrom,
  dateTo,
}: TransactionFilters = {}) {
  const term = search?.trim();
  return selectWithDetails()
    .where(
      and(
        term
          ? or(
              sql`instr(lower(${transactions.note}), lower(${term})) > 0`,
              sql`instr(lower(${categories.name}), lower(${term})) > 0`,
            )
          : undefined,
        type && type !== 'all' ? eq(transactions.type, type) : undefined,
        categoryId ? eq(transactions.categoryId, categoryId) : undefined,
        accountId ? eq(transactions.accountId, accountId) : undefined,
        dateFrom === undefined ? undefined : gte(transactions.date, dateFrom),
        dateTo === undefined ? undefined : lte(transactions.date, dateTo),
      ),
    )
    .orderBy(desc(transactions.date), desc(transactions.createdAt))
    .all();
}

export type TransactionWithDetails = Awaited<ReturnType<typeof getFiltered>>[number];

export async function getById(id: string) {
  return selectWithDetails().where(eq(transactions.id, id)).get() ?? null;
}

export async function create(values: CreateTransaction) {
  return getDatabase()
    .insert(transactions)
    .values({ ...values, id: randomUUID() })
    .returning()
    .get();
}

export async function update(id: string, changes: UpdateTransaction) {
  return getDatabase()
    .update(transactions)
    .set({ ...changes, updatedAt: Date.now() })
    .where(eq(transactions.id, id))
    .returning()
    .get();
}

export async function remove(id: string) {
  getDatabase().delete(transactions).where(eq(transactions.id, id)).run();
}

/** Both date bounds are inclusive and expressed in Unix milliseconds. Returns sums in cents. */
export async function getTotalsByType({ startDate, endDate }: TransactionDateRange = {}) {
  const rows = getDatabase()
    .select({ type: transactions.type, total: sql`sum(${transactions.amount})`.mapWith(Number) })
    .from(transactions)
    .where(
      and(
        startDate === undefined ? undefined : gte(transactions.date, startDate),
        endDate === undefined ? undefined : lte(transactions.date, endDate),
      ),
    )
    .groupBy(transactions.type)
    .all();

  const totals = { income: 0, expense: 0 };
  for (const { type, total } of rows) {
    if (!Number.isSafeInteger(total))
      throw new RangeError('Transaction total exceeds the safe range in cents.');
    totals[type] = total;
  }
  return totals;
}
