/// <reference types="node" />
import { readFileSync } from 'node:fs';
import { drizzle } from 'drizzle-orm/node-sqlite';
import { accounts, categories, transactions } from '@/db/schema';
import * as repo from '@/features/budgets/repository';
import * as categoryRepo from '@/features/categories/repository';
import * as accountRepo from '@/features/accounts/repository';

jest.mock('@/db/client', () => ({ getDatabase: () => mockDb }));
jest.mock('expo-crypto', () => ({
  randomUUID: () => jest.requireActual('node:crypto').randomUUID(),
}));
const mockDb = drizzle(':memory:');
const food = { categoryId: 'food', currency: 'USD', amount: 100 };
beforeEach(() => {
  const db = mockDb.$client;
  db.exec('pragma foreign_keys=on; begin');
  db.exec(readFileSync('drizzle/20261130182805_initial/migration.sql', 'utf8'));
  for (const currency of ['USD', 'EUR'])
    mockDb.insert(accounts).values({ id: currency, currency, type: 'cash', name: currency }).run();
  for (const id of ['food', 'travel', 'salary'])
    mockDb
      .insert(categories)
      .values({
        id,
        name: id,
        type: id === 'salary' ? 'income' : 'expense',
        icon: 'car',
        color: '#123456',
      })
      .run();
  for (const [i, categoryId, accountId, date] of [
    [1, 'food', 'USD', 1],
    [2, 'food', 'EUR', 2],
    [3, 'travel', 'USD', 3],
    [4, 'food', 'USD', 4],
    [5, 'salary', 'USD', 2],
  ] as const)
    mockDb
      .insert(transactions)
      .values({
        id: String(i),
        categoryId,
        accountId,
        date,
        amount: i * 10,
        type: i === 5 ? 'income' : 'expense',
      })
      .run();
  db.exec(readFileSync('drizzle/20261217084518_breezy_ikaris/migration.sql', 'utf8'));
  db.exec(readFileSync('drizzle/20261217092100_messy_killmonger/migration.sql', 'utf8'));
  db.exec('commit');
});
afterEach(() => {
  mockDb.$client.exec(
    'drop table app_settings;drop table budgets; drop table transactions; drop table categories; drop table accounts',
  );
});
afterAll(() => mockDb.$client.close());
test('migration retains data, scopes spending and rejects duplicates', async () => {
  const overall = { ...food, categoryId: null };
  await repo.create(overall);
  const item = await repo.create(food);
  await repo.create({ ...food, currency: 'EUR' });
  await expect(repo.create(food)).rejects.toThrow(/already/);
  await expect(repo.create(overall)).rejects.toThrow(/already/);
  await expect(repo.update(item.id, { categoryId: null })).rejects.toThrow(/already/);
  await expect(repo.create({ ...food, categoryId: 'salary' })).rejects.toThrow(/expense/);
  await expect(repo.create({ ...food, currency: 'GBP' })).rejects.toThrow(/currency/);
  expect(
    (await repo.getBudgetsWithSpending(1, 3)).map((r) => [r.currency, r.categoryId, r.spent]),
  ).toEqual([
    ['EUR', 'food', 20n],
    ['USD', null, 40n],
    ['USD', 'food', 10n],
  ]);
});
test('unused category deletion removes its limits and protects expense type and account currency', async () => {
  const cat = await categoryRepo.create({
    type: 'expense',
    name: 'New',
    icon: 'car',
    color: '#123456',
  });
  await mockDb
    .insert(accounts)
    .values({ id: 'GBP', currency: 'GBP', type: 'cash', name: 'GBP' })
    .run();
  const b = await repo.create({ ...food, categoryId: cat.id, currency: 'GBP' });
  await expect(categoryRepo.update(cat.id, { type: 'income' })).rejects.toThrow(/budget/);
  await expect(accountRepo.remove('GBP')).rejects.toThrow(/budget/);
  await categoryRepo.remove(cat.id);
  expect(await repo.getById(b.id)).toBeNull();
});
test('reassignment preserves target and moves non-conflicting currencies', async () => {
  await repo.create(food);
  const target = await repo.create({ ...food, categoryId: 'travel', amount: 200 });
  const eur = await repo.create({ ...food, currency: 'EUR' });
  await categoryRepo.reassignAndRemove('food', 'travel');
  expect(await repo.getAll()).toHaveLength(2);
  expect(await repo.getById(target.id)).toEqual(target);
  expect(await repo.getById(eur.id)).toMatchObject({ categoryId: 'travel' });
  expect((await repo.getBudgetsWithSpending(1, 3)).map((b) => b.spent)).toEqual([20n, 40n]);
});
