import { and, eq, isNull, ne, sql } from 'drizzle-orm';
import { randomUUID } from 'expo-crypto';
import { getDatabase, type LedgerTransaction } from '@/db/client';
import { accounts, budgets, categories, type Budget, type Category } from '@/db/schema';

type Input = Pick<Budget, 'categoryId' | 'amount' | 'currency'>;
const immediate = { behavior: 'immediate' } as const;

export async function getAll() {
  return getDatabase().select().from(budgets).all();
}
export async function getById(id: string) {
  return getDatabase().select().from(budgets).where(eq(budgets.id, id)).get() ?? null;
}

function validate(tx: LedgerTransaction, { categoryId, currency, amount }: Input, id?: string) {
  if (!Number.isSafeInteger(amount) || amount <= 0)
    throw new Error('Enter a positive budget amount.');
  if (!tx.select().from(accounts).where(eq(accounts.currency, currency)).get())
    throw new Error('Choose an account currency.');
  if (
    categoryId !== null &&
    tx.select().from(categories).where(eq(categories.id, categoryId)).get()?.type !== 'expense'
  )
    throw new Error('Choose an expense category.');
  const duplicate = tx
    .select()
    .from(budgets)
    .where(
      and(
        eq(budgets.currency, currency),
        categoryId === null ? isNull(budgets.categoryId) : eq(budgets.categoryId, categoryId),
        id === undefined ? undefined : ne(budgets.id, id),
      ),
    )
    .get();
  if (duplicate)
    throw new Error(
      categoryId === null
        ? 'An overall budget already exists in ' + currency + '.'
        : 'This category already has a budget in ' + currency + '.',
    );
}

export async function create(values: Input) {
  return getDatabase().transaction((tx) => {
    validate(tx, values);
    return tx
      .insert(budgets)
      .values({ ...values, id: randomUUID() })
      .returning()
      .get();
  }, immediate);
}
export async function update(id: string, changes: Partial<Input>) {
  return getDatabase().transaction((tx) => {
    const current = tx.select().from(budgets).where(eq(budgets.id, id)).get();
    if (!current) throw new Error('Budget not found.');
    validate(tx, { ...current, ...changes }, id);
    return tx
      .update(budgets)
      .set({ ...changes, updatedAt: Date.now() })
      .where(eq(budgets.id, id))
      .returning()
      .get();
  }, immediate);
}
export async function remove(id: string) {
  getDatabase().delete(budgets).where(eq(budgets.id, id)).run();
}

export type BudgetWithSpending = Budget & {
  category: Pick<Category, 'id' | 'name' | 'icon' | 'color'> | null;
  spent: bigint;
};
export async function getBudgetsWithSpending(
  monthStart: number,
  monthEnd: number,
): Promise<BudgetWithSpending[]> {
  const rows = getDatabase().all<
    Budget & Pick<Category, 'name' | 'icon' | 'color'> & { spent: string }
  >(sql`
 with spending as (
 select t.category_id,upper(a.currency) as currency,sum(t.amount) as total
 from transactions t join accounts a on a.id=t.account_id
 where t.type='expense' and t.date between ${monthStart} and ${monthEnd}
 group by t.category_id,upper(a.currency)
 )
 select b.id,b.category_id as categoryId,b.currency,b.amount,b.created_at as createdAt,b.updated_at as updatedAt,
 c.name,c.icon,c.color,cast(coalesce(sum(s.total),0) as text) as spent
 from budgets b left join categories c on c.id=b.category_id
 left join spending s on s.currency=b.currency and (b.category_id is null or b.category_id=s.category_id)
 group by b.id order by b.currency,c.name
 `);
  return rows.map(({ name, icon, color, spent, ...row }) => ({
    ...row,
    spent: BigInt(spent),
    category: row.categoryId === null ? null : { id: row.categoryId, name, icon, color },
  }));
}
