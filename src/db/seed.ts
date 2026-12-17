import { randomUUID } from 'expo-crypto';

import type { Database, LedgerTransaction } from '@/db/client';
import { accounts, categories, type NewCategory } from '@/db/schema';

const defaults: Omit<NewCategory, 'id' | 'isDefault' | 'createdAt'>[] = [
  { name: 'Food', type: 'expense', icon: 'restaurant-outline', color: '#ea580c' },
  { name: 'Transport', type: 'expense', icon: 'bus-outline', color: '#2563eb' },
  { name: 'Shopping', type: 'expense', icon: 'bag-outline', color: '#db2777' },
  { name: 'Bills', type: 'expense', icon: 'receipt-outline', color: '#7c3aed' },
  { name: 'Health', type: 'expense', icon: 'medkit-outline', color: '#dc2626' },
  { name: 'Entertainment', type: 'expense', icon: 'game-controller-outline', color: '#0891b2' },
  { name: 'Other', type: 'expense', icon: 'ellipsis-horizontal-circle-outline', color: '#64748b' },
  { name: 'Salary', type: 'income', icon: 'cash-outline', color: '#15803d' },
  { name: 'Freelance', type: 'income', icon: 'laptop-outline', color: '#0f766e' },
  { name: 'Gift', type: 'income', icon: 'gift-outline', color: '#a21caf' },
  { name: 'Other', type: 'income', icon: 'ellipsis-horizontal-circle-outline', color: '#4d7c0f' },
];

export function seedDatabase(db: Database) {
  db.transaction(seedRows, { behavior: 'immediate' });
}
export function seedRows(tx: LedgerTransaction) {
  if (!tx.select({ id: accounts.id }).from(accounts).limit(1).get()) {
    tx.insert(accounts)
      .values({ id: randomUUID(), name: 'Cash', type: 'cash', currency: 'USD' })
      .run();
  }

  if (!tx.select({ id: categories.id }).from(categories).limit(1).get()) {
    tx.insert(categories)
      .values(defaults.map((category) => ({ ...category, id: randomUUID(), isDefault: true })))
      .run();
  }
}
