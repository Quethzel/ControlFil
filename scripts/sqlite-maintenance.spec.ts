import Database from 'better-sqlite3';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { migrateDatabase, openDatabase } from '../src/lib/server/db/connection.js';
import { createBackup, restoreBackup, verifyBackup } from './sqlite-maintenance.js';

let directory: string;
let backupDirectory: string;
let databasePath: string;

function createDatabase(path: string, value: string) {
	const database = new Database(path);
	database.pragma('journal_mode = WAL');
	database.exec(
		'CREATE TABLE items (value TEXT NOT NULL); CREATE TABLE __drizzle_migrations (id INTEGER PRIMARY KEY, hash TEXT NOT NULL, created_at NUMERIC);'
	);
	database
		.prepare('INSERT INTO __drizzle_migrations (hash, created_at) VALUES (?, ?)')
		.run('abc', 1);
	database.prepare('INSERT INTO items (value) VALUES (?)').run(value);
	database.close();
}

function valueAt(path: string) {
	const database = new Database(path, { readonly: true });
	try {
		return (database.prepare('SELECT value FROM items').get() as { value: string }).value;
	} finally {
		database.close();
	}
}

beforeEach(() => {
	directory = mkdtempSync(join(tmpdir(), 'filbase-sqlite-maintenance-'));
	backupDirectory = join(directory, 'backups');
	databasePath = join(directory, 'source.db');
	createDatabase(databasePath, 'original');
});

afterEach(() => rmSync(directory, { recursive: true, force: true }));

describe('respaldo operativo SQLite', () => {
	it('consolida un WAL abierto y verifica los índices casefold de FILBASE', async () => {
		const path = join(directory, 'filbase.db');
		const connection = openDatabase(path);
		try {
			migrateDatabase(connection);
			connection.sqlite.prepare('INSERT INTO manufacturers (name) VALUES (?)').run('Ficticio');
			expect(existsSync(path + '-wal')).toBe(true);
			const result = await createBackup({
				databasePath: path,
				backupDirectory,
				appVersion: '0.1.0'
			});
			const copy = new Database(result.databasePath, { readonly: true });
			try {
				expect(copy.prepare('SELECT name FROM manufacturers').get()).toEqual({ name: 'Ficticio' });
			} finally {
				copy.close();
			}
		} finally {
			connection.close();
		}
	});
	it('crea copia consistente y verificable con esquema y metadatos', async () => {
		const result = await createBackup({
			databasePath,
			backupDirectory,
			appVersion: '1.2.3',
			now: new Date('2026-11-24T12:34:56.000Z')
		});
		expect(result.databasePath).toContain('filbase-1.2.3-20261124T123456Z.db');
		expect(valueAt(result.databasePath)).toBe('original');
		expect(verifyBackup(result.databasePath)).toMatchObject({
			appVersion: '1.2.3',
			integrityCheck: 'ok',
			schema: { migrations: [{ id: 1, hash: 'abc', createdAt: 1 }] }
		});
	});

	it('rechaza corrupción y nombres repetidos sin sobrescribir', async () => {
		const now = new Date('2026-11-24T12:34:56.000Z');
		const result = await createBackup({ databasePath, backupDirectory, appVersion: '1.0.0', now });
		await expect(
			createBackup({ databasePath, backupDirectory, appVersion: '1.0.0', now })
		).rejects.toThrow('no se sobrescribirá');
		writeFileSync(result.databasePath, 'corrupto');
		expect(() => verifyBackup(result.databasePath)).toThrow(/tamaño|SHA-256/);
	});
});

describe('restauración operativa SQLite', () => {
	it('exige servicio detenido, ruta segura y versión compatible', async () => {
		const result = await createBackup({ databasePath, backupDirectory, appVersion: '1.0.0' });
		const base = {
			backupPath: result.databasePath,
			backupDirectory,
			databasePath: join(directory, 'active.db')
		};
		expect(() => restoreBackup({ ...base, appVersion: '1.0.0', appStopped: false })).toThrow(
			'detenido'
		);
		expect(() => restoreBackup({ ...base, appVersion: '2.0.0', appStopped: true })).toThrow(
			'requiere FILBASE 1.0.0'
		);
		expect(() =>
			restoreBackup({ ...base, backupPath: databasePath, appVersion: '1.0.0', appStopped: true })
		).toThrow('directorio de respaldos');
	});

	it('reemplaza, aparta la base vigente y elimina WAL/SHM antiguos', async () => {
		const result = await createBackup({ databasePath, backupDirectory, appVersion: '1.0.0' });
		const data = join(directory, 'data');
		mkdirSync(data);
		const active = join(data, 'controlfil.db');
		createDatabase(active, 'vigente');
		writeFileSync(`${active}-wal`, 'antiguo');
		writeFileSync(`${active}-shm`, 'antiguo');
		const restored = restoreBackup({
			backupPath: result.databasePath,
			backupDirectory,
			databasePath: active,
			appVersion: '1.0.0',
			appStopped: true,
			now: new Date('2026-11-24T12:34:56.000Z')
		});
		expect(existsSync(`${active}-wal`)).toBe(false);
		expect(existsSync(`${active}-shm`)).toBe(false);
		expect(valueAt(active)).toBe('original');
		expect(restored.displacedPath && valueAt(restored.displacedPath)).toBe('vigente');
	});

	it('no altera la base activa cuando falla la verificación previa', async () => {
		const result = await createBackup({ databasePath, backupDirectory, appVersion: '1.0.0' });
		const active = join(directory, 'active.db');
		createDatabase(active, 'vigente');
		const metadata = JSON.parse(readFileSync(result.metadataPath, 'utf8'));
		metadata.sha256 = '0'.repeat(64);
		writeFileSync(result.metadataPath, JSON.stringify(metadata));
		expect(() =>
			restoreBackup({
				backupPath: result.databasePath,
				backupDirectory,
				databasePath: active,
				appVersion: '1.0.0',
				appStopped: true
			})
		).toThrow('SHA-256');
		expect(valueAt(active)).toBe('vigente');
	});

	it('devuelve el WAL cuando falla el movimiento del SHM', async () => {
		const result = await createBackup({ databasePath, backupDirectory, appVersion: '1.0.0' });
		const active = join(directory, 'active.db');
		createDatabase(active, 'vigente');
		writeFileSync(`${active}-wal`, 'wal original');
		const original = readFileSync(active);
		mkdirSync(`${active}-shm`);
		expect(() =>
			restoreBackup({
				backupPath: result.databasePath,
				backupDirectory,
				databasePath: active,
				appVersion: '1.0.0',
				appStopped: true
			})
		).toThrow('archivo regular');
		expect(readFileSync(`${active}-wal`, 'utf8')).toBe('wal original');
		expect(readFileSync(active)).toEqual(original);
	});
});
