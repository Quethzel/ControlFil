import Database from 'better-sqlite3';
import { drizzle } from 'drizzle-orm/better-sqlite3';
import { migrate } from 'drizzle-orm/better-sqlite3/migrator';
import { dirname, resolve } from 'node:path';
import { mkdirSync } from 'node:fs';
import * as schema from './schema.js';

export const casefold = (value: string) => value.normalize('NFC').trim().toLocaleLowerCase('es');

export function openDatabase(path: string) {
	if (path !== ':memory:') mkdirSync(dirname(resolve(path)), { recursive: true });
	const sqlite = new Database(path);
	sqlite.function('casefold', { deterministic: true }, (value) => casefold(String(value)));
	sqlite.pragma('foreign_keys = ON');
	sqlite.pragma('busy_timeout = 5000');
	sqlite.pragma('journal_mode = WAL');
	const db = drizzle(sqlite, { schema });
	return { db, sqlite, close: () => sqlite.close() };
}
export type Connection = ReturnType<typeof openDatabase>;
export function migrateDatabase(connection: Connection) {
	migrate(connection.db, { migrationsFolder: resolve('drizzle') });
}
