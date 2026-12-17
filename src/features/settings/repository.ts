import { eq } from 'drizzle-orm';
import { getDatabase } from '@/db/client';
import { accounts, appSettings } from '@/db/schema';
import {
  settingsSchema,
  parseSettings,
  type Settings,
  type SettingKey,
} from '@/features/settings/settings';

export async function getAll(defaults: Settings) {
  const db = getDatabase();
  const stored = Object.fromEntries(
    db
      .select()
      .from(appSettings)
      .all()
      .map((r) => [r.key, r.value]),
  );
  return parseSettings(
    stored,
    defaults,
    new Set(
      db
        .select({ id: accounts.id })
        .from(accounts)
        .all()
        .map((a) => a.id),
    ),
  );
}
export async function get<K extends SettingKey>(key: K, defaults: Settings) {
  return (await getAll(defaults))[key];
}
export async function set<K extends SettingKey>(key: K, input: Settings[K]) {
  const value = settingsSchema.shape[key].parse(input);
  getDatabase().transaction(
    (tx) => {
      if (value === null) {
        tx.delete(appSettings).where(eq(appSettings.key, key)).run();
        return;
      }
      if (
        key === 'defaultAccountId' &&
        !tx.select().from(accounts).where(eq(accounts.id, value)).get()
      )
        throw new Error('Account not found.');
      const updatedAt = Date.now();
      tx.insert(appSettings)
        .values({ key, value, updatedAt })
        .onConflictDoUpdate({ target: appSettings.key, set: { value, updatedAt } })
        .run();
    },
    { behavior: 'immediate' },
  );
}
