import { asc, eq } from 'drizzle-orm';
import { randomUUID } from 'expo-crypto';

import { getDatabase } from '@/db/client';
import { categories, transactions, type NewCategory, type CategoryType } from '@/db/schema';

export type CreateCategory = Omit<NewCategory, 'id' | 'createdAt'>;
export type UpdateCategory = Partial<CreateCategory>;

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

export async function create(values: CreateCategory) {
  return getDatabase()
    .insert(categories)
    .values({ ...values, id: randomUUID() })
    .returning()
    .get();
}

export async function update(id: string, changes: UpdateCategory) {
  if (Object.values(changes).every((value) => value === undefined)) {
    return getDatabase().select().from(categories).where(eq(categories.id, id)).get();
  }
  return getDatabase()
    .update(categories)
    .set(changes)
    .where(eq(categories.id, id))
    .returning()
    .get();
}

export async function remove(id: string) {
  getDatabase().transaction(
    (tx) => {
      const referenced = tx
        .select({ id: transactions.id })
        .from(transactions)
        .where(eq(transactions.categoryId, id))
        .limit(1)
        .get();

      if (referenced) throw new Error('Cannot delete a category with transactions.');
      tx.delete(categories).where(eq(categories.id, id)).run();
    },
    { behavior: 'immediate' },
  );
}
