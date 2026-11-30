import { asc, eq } from 'drizzle-orm';
import { randomUUID } from 'expo-crypto';

import { getDatabase } from '@/db/client';
import { accounts, transactions, type NewAccount } from '@/db/schema';

export type CreateAccount = Omit<NewAccount, 'id' | 'createdAt' | 'updatedAt'>;
export type UpdateAccount = Partial<CreateAccount>;

export async function getAll() {
  return getDatabase().select().from(accounts).orderBy(asc(accounts.name)).all();
}

export async function create(values: CreateAccount) {
  return getDatabase()
    .insert(accounts)
    .values({ ...values, id: randomUUID() })
    .returning()
    .get();
}

export async function update(id: string, changes: UpdateAccount) {
  return getDatabase()
    .update(accounts)
    .set({ ...changes, updatedAt: Date.now() })
    .where(eq(accounts.id, id))
    .returning()
    .get();
}

export async function remove(id: string) {
  getDatabase().transaction(
    (tx) => {
      const referenced = tx
        .select({ id: transactions.id })
        .from(transactions)
        .where(eq(transactions.accountId, id))
        .limit(1)
        .get();

      if (referenced) throw new Error('Cannot delete an account with transactions.');
      tx.delete(accounts).where(eq(accounts.id, id)).run();
    },
    { behavior: 'immediate' },
  );
}
