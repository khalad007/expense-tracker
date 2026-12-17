import { and, asc, eq, sql } from 'drizzle-orm';
import { randomUUID } from 'expo-crypto';
import { getDatabase } from '@/db/client';
import {
  budgets,
  categories,
  transactions,
  type NewCategory,
  type CategoryType,
} from '@/db/schema';

export type CreateCategory = Omit<NewCategory, 'id' | 'createdAt'>;
export type UpdateCategory = Partial<CreateCategory>;
const immediate = { behavior: 'immediate' } as const;
const countUsage = sql<number>`(select count(*) from ${transactions} where "transactions"."category_id" = "categories"."id")`;

export async function getAll() {
  return getDatabase().select().from(categories).orderBy(asc(categories.name)).all();
}
export async function getByType(type: CategoryType) {
  return getDatabase()
    .select()
    .from(categories)
    .where(eq(categories.type, type))
    .orderBy(asc(categories.name))
    .all();
}
function details() {
  return getDatabase().select({ category: categories, usageCount: countUsage }).from(categories);
}

export async function getAllWithUsageCount() {
  return details().orderBy(asc(categories.name)).all();
}

export async function getById(id: string) {
  return details().where(eq(categories.id, id)).get() ?? null;
}

function normalizeName(value: string) {
  const name = value.trim();
  if (!name.length || name.length > 30) throw new Error('Use a name between 1 and 30 characters.');
  return name;
}

function checkName(rows: { id: string; name: string }[], name: string, id?: string) {
  if (rows.some((row) => row.id !== id && row.name.trim().toLowerCase() === name.toLowerCase())) {
    throw new Error('A category with this name already exists for this type.');
  }
}

export async function create(values: CreateCategory) {
  const name = normalizeName(values.name);
  return getDatabase().transaction((tx) => {
    checkName(
      tx
        .select({ id: categories.id, name: categories.name })
        .from(categories)
        .where(eq(categories.type, values.type))
        .all(),
      name,
    );
    return tx
      .insert(categories)
      .values({ ...values, name, id: randomUUID() })
      .returning()
      .get();
  }, immediate);
}

export async function update(id: string, changes: UpdateCategory) {
  return getDatabase().transaction((tx) => {
    const existing = tx
      .select({ row: categories, usageCount: countUsage })
      .from(categories)
      .where(eq(categories.id, id))
      .get();
    if (!existing) throw new Error('Category not found.');
    const name = normalizeName(changes.name ?? existing.row.name);
    const type = changes.type ?? existing.row.type;
    if (existing.usageCount && type !== existing.row.type) {
      throw new Error('Type is locked for categories with transactions.');
    }
    if (
      type !== existing.row.type &&
      tx.select().from(budgets).where(eq(budgets.categoryId, id)).get()
    )
      throw new Error('Remove category budgets before changing type.');
    checkName(
      tx
        .select({ id: categories.id, name: categories.name })
        .from(categories)
        .where(eq(categories.type, type))
        .all(),
      name,
      id,
    );
    return tx
      .update(categories)
      .set({ ...changes, name, isDefault: existing.row.isDefault })
      .where(eq(categories.id, id))
      .returning()
      .get();
  }, immediate);
}

function deleteCategory(id: string, targetId?: string) {
  getDatabase().transaction((tx) => {
    const source = tx
      .select({ row: categories, usageCount: countUsage })
      .from(categories)
      .where(eq(categories.id, id))
      .get();
    if (!source) throw new Error('Category not found.');
    if (source.row.isDefault) throw new Error('Default categories cannot be deleted.');
    if (targetId !== undefined) {
      const target = tx.select().from(categories).where(eq(categories.id, targetId)).get();
      if (!target || target.id === id || target.type !== source.row.type) {
        throw new Error('Choose another category of the same type.');
      }
      for (const budget of tx.select().from(budgets).where(eq(budgets.categoryId, id)).all()) {
        const conflict = tx
          .select()
          .from(budgets)
          .where(and(eq(budgets.categoryId, targetId), eq(budgets.currency, budget.currency)))
          .get();
        if (!conflict)
          tx.update(budgets)
            .set({ categoryId: targetId, updatedAt: Date.now() })
            .where(eq(budgets.id, budget.id))
            .run();
      }
      tx.update(transactions)
        .set({ categoryId: targetId, updatedAt: Date.now() })
        .where(eq(transactions.categoryId, id))
        .run();
    } else if (source.usageCount) {
      throw new Error(
        `This category is used by ${source.usageCount} transaction(s). Choose a destination before deleting.`,
      );
    }
    tx.delete(budgets).where(eq(budgets.categoryId, id)).run();
    tx.delete(categories).where(eq(categories.id, id)).run();
  }, immediate);
}

export async function remove(id: string) {
  deleteCategory(id);
}

export async function reassignAndRemove(id: string, targetId: string) {
  deleteCategory(id, targetId);
}
