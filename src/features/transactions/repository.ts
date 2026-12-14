import { and, desc, eq, gte, lte, or, sql } from 'drizzle-orm';
import { randomUUID } from 'expo-crypto';

import { getDatabase } from '@/db/client';
import { endOfDay, localDatePeriods, startOfDay } from '@/lib/dates';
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

export async function getExpenseByCategory(
  dateFrom: number,
  dateTo: number,
  type: TransactionType,
) {
  const rows = getDatabase().all<{
    categoryId: string;
    name: string;
    icon: typeof categories.$inferSelect.icon;
    color: string;
    currency: string;
    total: string;
    percentage: number;
  }>(sql`
    with grouped as (
      select c.id as categoryId, c.name, c.icon, c.color, upper(a.currency) as currency, sum(t.amount) as amount
      from transactions t join categories c on c.id = t.category_id join accounts a on a.id = t.account_id
      where t.date between ${dateFrom} and ${dateTo} and t.type = ${type}
      group by c.id, upper(a.currency)
    )
    select categoryId, name, icon, color, currency, cast(amount as text) as total,
      100.0 * amount / sum(amount) over (partition by currency) as percentage
    from grouped order by currency, amount desc, categoryId
  `);
  return rows.map(({ total, ...row }) => ({ ...row, total: BigInt(total) }));
}

function statsPeriods(dateFrom: number, dateTo: number, unit: 'day' | 'month') {
  const periods = JSON.stringify(localDatePeriods({ dateFrom, dateTo }, unit));
  return sql`select value ->> '$.key' as period, value ->> '$.first' as first,
    value ->> '$.last' as last from json_each(${periods})`;
}

export async function getMonthlyTotals(dateFrom: number, dateTo: number) {
  const rows = getDatabase().all<{
    month: number;
    currency: string;
    income: string;
    expense: string;
  }>(sql`
    with periods as (${statsPeriods(dateFrom, dateTo, 'month')})
    select p.period as month, upper(a.currency) as currency,
      cast(sum(case when t.type = 'income' then t.amount else 0 end) as text) as income,
      cast(sum(case when t.type = 'expense' then t.amount else 0 end) as text) as expense
    from periods p join transactions t on t.date between p.first and p.last join accounts a on a.id = t.account_id
    group by p.period, upper(a.currency) order by p.period, currency
  `);
  return rows.map(({ income, expense, ...row }) => ({
    ...row,
    income: BigInt(income),
    expense: BigInt(expense),
  }));
}

export async function getDailyTotals(dateFrom: number, dateTo: number, type: TransactionType) {
  const rows = getDatabase().all<{ day: number; currency: string; total: string }>(sql`
    with periods as (${statsPeriods(dateFrom, dateTo, 'day')})
    select p.period as day, upper(a.currency) as currency, cast(sum(t.amount) as text) as total
    from periods p join transactions t on t.date between p.first and p.last join accounts a on a.id = t.account_id
    where t.type = ${type}
    group by p.period, upper(a.currency) order by p.period, currency
  `);
  return rows.map(({ total, ...row }) => ({ ...row, total: BigInt(total) }));
}

export async function getRangeSummary(dateFrom: number, dateTo: number) {
  const rows = getDatabase().all<{
    currency: string;
    income: string;
    expense: string;
    net: string;
    transactionCount: number;
    expenseId: string | null;
    expenseAmount: string | null;
    expenseCategory: string | null;
    expenseDate: number | null;
  }>(sql`
    with filtered as (
      select t.*, upper(a.currency) as currency, c.name as category
      from transactions t join accounts a on a.id = t.account_id join categories c on c.id = t.category_id
      where t.date between ${dateFrom} and ${dateTo}
    ), totals as (
      select currency, sum(case when type = 'income' then amount else 0 end) as income,
        sum(case when type = 'expense' then amount else 0 end) as expense, count(*) as transactionCount
      from filtered group by currency
    ), expenses as (
      select *, row_number() over (partition by currency order by amount desc, date desc, created_at desc, id) as rank
      from filtered where type = 'expense'
    )
    select totals.currency, cast(income as text) as income, cast(expense as text) as expense,
      cast(income - expense as text) as net, transactionCount,
      expenses.id as expenseId, cast(expenses.amount as text) as expenseAmount,
      expenses.category as expenseCategory, expenses.date as expenseDate
    from totals left join expenses on totals.currency = expenses.currency and expenses.rank = 1
    order by totals.currency
  `);
  return rows.map(
    ({ income, expense, net, expenseId, expenseAmount, expenseCategory, expenseDate, ...row }) => ({
      ...row,
      income: BigInt(income),
      expense: BigInt(expense),
      net: BigInt(net),
      biggestExpense:
        expenseId !== null &&
        expenseAmount !== null &&
        expenseCategory !== null &&
        expenseDate !== null
          ? {
              id: expenseId,
              amount: BigInt(expenseAmount),
              category: expenseCategory,
              date: expenseDate,
            }
          : null,
    }),
  );
}

export async function getRecent(limit = 5) {
  return selectWithDetails()
    .orderBy(desc(transactions.date), desc(transactions.createdAt))
    .limit(limit)
    .all();
}

export async function getMonthSummary(monthStart: number, monthEnd: number) {
  const rows = getDatabase().all<{
    currency: string;
    income: string;
    expense: string;
    net: string;
    transactionCount: number;
  }>(sql`
    with monthly as (
      select upper(a.currency) as currency,
        sum(case when t.type = 'income' then t.amount else 0 end) as income,
        sum(case when t.type = 'expense' then t.amount else 0 end) as expense,
        count(*) as transactionCount
      from transactions t join accounts a on a.id = t.account_id
      where t.date between ${monthStart} and ${monthEnd}
      group by upper(a.currency)
    )
    select currency, cast(income as text) as income, cast(expense as text) as expense,
      cast(income - expense as text) as net, transactionCount
    from monthly order by currency
  `);
  return rows.map(({ income, expense, net, ...row }) => ({
    ...row,
    income: BigInt(income),
    expense: BigInt(expense),
    net: BigInt(net),
  }));
}

export async function getTopExpenseCategories(monthStart: number, monthEnd: number, limit = 3) {
  const rows = getDatabase().all<{
    categoryId: string;
    name: string;
    icon: typeof categories.$inferSelect.icon;
    color: string;
    currency: string;
    total: string;
    percentage: number;
  }>(sql`
    with category_totals as (
      select c.id as categoryId, c.name, c.icon, c.color, upper(a.currency) as currency,
        sum(t.amount) as total
      from transactions t join accounts a on a.id = t.account_id
        join categories c on c.id = t.category_id
      where t.type = 'expense' and t.date between ${monthStart} and ${monthEnd}
      group by upper(a.currency), c.id
    ), ranked as (
      select *, sum(total) over (partition by currency) as currencyTotal,
        row_number() over (partition by currency order by total desc, name, categoryId) as position
      from category_totals
    )
    select categoryId, name, icon, color, currency, cast(total as text) as total,
      100.0 * total / currencyTotal as percentage
    from ranked where position <= ${limit} order by currency, position
  `);
  return rows.map(({ total, ...row }) => ({ ...row, total: BigInt(total) }));
}

export async function getDailyExpenseTotals(monthStart: number, monthEnd: number) {
  // Bind local day boundaries so SQLite uses the device's calendar on every platform.
  const days = [];
  for (let day = startOfDay(new Date(monthStart)); day.getTime() <= monthEnd;) {
    const dayEnd = endOfDay(day).getTime();
    days.push(
      sql`(${day.getTime()}, ${Math.max(day.getTime(), monthStart)}, ${Math.min(dayEnd, monthEnd)})`,
    );
    day = new Date(dayEnd + 1);
  }
  if (!days.length) return [];
  const rows = getDatabase().all<{
    day: number;
    currency: string;
    total: string;
    monthTotal: string;
  }>(sql`
    with days(day, first, last) as (values ${sql.join(days, sql`, `)})
    select d.day, upper(a.currency) as currency, cast(sum(t.amount) as text) as total,
      cast(sum(sum(t.amount)) over (partition by upper(a.currency)) as text) as monthTotal
    from days d join transactions t on t.date between d.first and d.last
      join accounts a on a.id = t.account_id
    where t.type = 'expense'
    group by d.day, upper(a.currency) order by d.day, currency
  `);
  return rows.map(({ total, monthTotal, ...row }) => ({
    ...row,
    total: BigInt(total),
    monthTotal: BigInt(monthTotal),
  }));
}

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
