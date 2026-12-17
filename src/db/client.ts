import { drizzle } from 'drizzle-orm/expo-sqlite';
import { openDatabaseAsync, openDatabaseSync } from 'expo-sqlite';
import { Platform } from 'react-native';

async function openDatabase() {
  const name = 'expense-tracker.db';
  const options = { enableChangeListener: true };
  // The web SQLite worker must finish loading before it can handle synchronous queries.
  const sqlite =
    Platform.OS === 'web'
      ? await openDatabaseAsync(name, options)
      : openDatabaseSync(name, options);

  try {
    sqlite.execSync('PRAGMA foreign_keys = ON');
    return drizzle(sqlite);
  } catch (error) {
    sqlite.closeSync();
    throw error;
  }
}

export type Database = Awaited<ReturnType<typeof openDatabase>>;

export type LedgerTransaction = Parameters<Parameters<Database['transaction']>[0]>[0];

export let db: Database | undefined;
let opening: Promise<Database> | undefined;

// Called after mount so web server rendering never opens the client database.
export async function initializeDatabase(): Promise<Database> {
  if (db) return db;
  const pending = (opening ??= openDatabase());

  try {
    db = await pending;
    return db;
  } finally {
    if (opening === pending) opening = undefined;
  }
}

export function getDatabase(): Database {
  if (!db) throw new Error('The expense tracker database is not initialized.');
  return db;
}
