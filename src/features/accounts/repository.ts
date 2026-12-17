import { and, ne, asc, count, eq, sql } from 'drizzle-orm';
import { randomUUID } from 'expo-crypto';
import { getDatabase, type LedgerTransaction } from '@/db/client';
import { appSettings, budgets, accounts, transactions, type NewAccount } from '@/db/schema';

export type CreateAccount = Omit<NewAccount, 'id' | 'createdAt' | 'updatedAt'>;
export type UpdateAccount = Partial<CreateAccount>;
const immediate = { behavior: 'immediate' } as const;
const countUsage = sql<number>`(select count(*) from ${transactions} where "transactions"."account_id" = "accounts"."id")`;

export async function getAll() {
  return getDatabase().select().from(accounts).orderBy(asc(accounts.name)).all();
}

function details() {
  return getDatabase()
    .select({
      account: accounts,
      usageCount: countUsage,
      balance: sql<string>`cast(${accounts.initialBalance} + coalesce((
    select sum(case when ${transactions.type} = 'income' then ${transactions.amount} else -${transactions.amount} end)
    from ${transactions} where "transactions"."account_id" = "accounts"."id"
  ), 0) as text)`,
    })
    .from(accounts);
}

export async function getAllWithBalance() {
  return details().orderBy(asc(accounts.name)).all();
}

export async function getTotalBalance() {
  const rows = getDatabase().all<{
    currency: string;
    total: string;
    maxAccountTransactions: number;
  }>(sql`
    with account_balances as (
      select upper(a.currency) as currency,
        a.initial_balance + coalesce(sum(case t.type when 'income' then t.amount else -t.amount end), 0) as balance,
        count(t.id) as transaction_count
      from accounts a left join transactions t on t.account_id = a.id
      group by a.id
    )
    select currency, cast(sum(balance) as text) as total,
      max(transaction_count) as maxAccountTransactions
    from account_balances group by currency order by currency
  `);
  return rows.map(({ total, ...row }) => ({ ...row, total: BigInt(total) }));
}

export async function getById(id: string) {
  return details().where(eq(accounts.id, id)).get() ?? null;
}

function normalizeName(value: string) {
  const name = value.trim();
  if (!name.length || name.length > 30) throw new Error('Use a name between 1 and 30 characters.');
  return name;
}

function checkName(rows: { id: string; name: string }[], name: string, id?: string) {
  if (rows.some((row) => row.id !== id && row.name.trim().toLowerCase() === name.toLowerCase())) {
    throw new Error('An account with this name already exists.');
  }
}

export async function create(values: CreateAccount) {
  const name = normalizeName(values.name);
  return getDatabase().transaction((tx) => {
    checkName(tx.select({ id: accounts.id, name: accounts.name }).from(accounts).all(), name);
    return tx
      .insert(accounts)
      .values({ ...values, name, id: randomUUID() })
      .returning()
      .get();
  }, immediate);
}

function checkCurrencyRemoval(tx: LedgerTransaction, id: string, currency: string) {
  if (
    tx.select().from(budgets).where(eq(budgets.currency, currency)).get() &&
    !tx
      .select()
      .from(accounts)
      .where(and(eq(accounts.currency, currency), ne(accounts.id, id)))
      .get()
  )
    throw new Error(
      'Remove ' + currency + ' budgets before removing the last account in this currency.',
    );
}
export async function update(id: string, changes: UpdateAccount) {
  return getDatabase().transaction((tx) => {
    const existing = tx
      .select({ row: accounts, usageCount: countUsage })
      .from(accounts)
      .where(eq(accounts.id, id))
      .get();
    if (!existing) throw new Error('Account not found.');
    const name = normalizeName(changes.name ?? existing.row.name);
    const currency = changes.currency ?? existing.row.currency;
    if (existing.usageCount && currency !== existing.row.currency) {
      throw new Error('Currency is locked for accounts with transactions.');
    }
    if (currency !== existing.row.currency) checkCurrencyRemoval(tx, id, existing.row.currency);
    checkName(tx.select({ id: accounts.id, name: accounts.name }).from(accounts).all(), name, id);
    return tx
      .update(accounts)
      .set({ ...changes, name, updatedAt: Date.now() })
      .where(eq(accounts.id, id))
      .returning()
      .get();
  }, immediate);
}

function deleteAccount(id: string, targetId?: string) {
  getDatabase().transaction((tx) => {
    const source = tx
      .select({ row: accounts, usageCount: countUsage })
      .from(accounts)
      .where(eq(accounts.id, id))
      .get();
    if (!source) throw new Error('Account not found.');
    if ((tx.select({ total: count() }).from(accounts).get()?.total ?? 0) <= 1)
      throw new Error('The last account cannot be deleted.');
    if (targetId !== undefined) {
      const target = tx.select().from(accounts).where(eq(accounts.id, targetId)).get();
      if (!target || target.id === id || target.currency !== source.row.currency) {
        throw new Error('Choose another account with the same currency.');
      }
      tx.update(transactions)
        .set({ accountId: targetId, updatedAt: Date.now() })
        .where(eq(transactions.accountId, id))
        .run();
    } else if (source.usageCount) {
      throw new Error(
        `This account is used by ${source.usageCount} transaction(s). Choose a destination before deleting.`,
      );
    }
    checkCurrencyRemoval(tx, id, source.row.currency);
    tx.delete(appSettings)
      .where(and(eq(appSettings.key, 'defaultAccountId'), eq(appSettings.value, id)))
      .run();
    tx.delete(accounts).where(eq(accounts.id, id)).run();
  }, immediate);
}

export async function remove(id: string) {
  deleteAccount(id);
}

export async function reassignAndRemove(id: string, targetId: string) {
  deleteAccount(id, targetId);
}
