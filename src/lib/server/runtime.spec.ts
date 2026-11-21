import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import Database from 'better-sqlite3';
import { drizzle } from 'drizzle-orm/better-sqlite3';
import { sql } from 'drizzle-orm';
import { argon2id, hash, verify } from 'argon2';
import { describe, expect, it } from 'vitest';

describe('compatibilidad de dependencias nativas', () => {
	it('persiste SQLite y permite leer los datos con Drizzle tras reabrir el archivo', () => {
		const directory = mkdtempSync(join(tmpdir(), 'controlfil-'));
		let client: Database.Database | undefined;
		try {
			const path = join(directory, 'test.db');
			client = new Database(path);
			client.pragma('journal_mode = WAL');
			client.exec('CREATE TABLE compatibility_probe (value TEXT NOT NULL)');
			client.prepare('INSERT INTO compatibility_probe (value) VALUES (?)').run('persistido');
			client.close();
			client = new Database(path);
			const db = drizzle(client);
			expect(db.get<{ value: string }>(sql`SELECT value FROM compatibility_probe`)).toEqual({
				value: 'persistido'
			});
			expect(client.pragma('integrity_check', { simple: true })).toBe('ok');
		} finally {
			if (client?.open) client.close();
			rmSync(directory, { recursive: true, force: true });
		}
	});

	it('genera Argon2id y distingue una contraseña válida de una incorrecta', async () => {
		const encoded = await hash('contraseña-solo-de-prueba', { type: argon2id });
		expect(encoded.startsWith('$argon2id$')).toBe(true);
		expect(await verify(encoded, 'contraseña-solo-de-prueba')).toBe(true);
		expect(await verify(encoded, 'incorrecta')).toBe(false);
	});
});
