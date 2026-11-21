import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { eq } from 'drizzle-orm';
import { openDatabase, migrateDatabase, type Connection } from '../db/connection.js';
import {
	adminAccount,
	counters,
	families,
	filaments,
	finishes,
	manufacturers,
	materials,
	sessions
} from '../db/schema.js';
import { createFilament } from '../filaments/create.js';
import {
	BackupValidationError,
	exportBackup,
	parseBackup,
	restoreBackup,
	type Backup
} from './service.js';

let connection: Connection;
let directory: string;

function seedCatalog(c: Connection, suffix = '') {
	const manufacturer = c.db
		.insert(manufacturers)
		.values({ name: `Bambu Lab${suffix}` })
		.returning()
		.get()!;
	const family = c.db
		.insert(families)
		.values({ manufacturerId: manufacturer.id, name: `Basic${suffix}` })
		.returning()
		.get()!;
	const material = c.db
		.insert(materials)
		.values({ name: `PLA${suffix}` })
		.returning()
		.get()!;
	const finish = c.db
		.insert(finishes)
		.values({ name: `Mate${suffix}` })
		.returning()
		.get()!;
	return createFilament(c, {
		familyId: family.id,
		materialId: material.id,
		finishId: finish.id,
		colorName: `Verde${suffix}`,
		hexColor: '#A5B9AC',
		externalId: '001-X',
		notes: 'Muestra física'
	});
}

beforeEach(() => {
	directory = mkdtempSync(join(tmpdir(), 'filbase-backup-'));
	connection = openDatabase(join(directory, 'catalog.db'));
	migrateDatabase(connection);
});

afterEach(() => {
	connection.close();
	rmSync(directory, { recursive: true, force: true });
});

describe('exportación JSON', () => {
	it('exporta catálogo, relaciones, metadatos y contadores sin secretos', () => {
		const item = seedCatalog(connection);
		connection.db
			.insert(adminAccount)
			.values({ id: 1, username: 'admin', passwordHash: 'hash-secreto' })
			.run();
		connection.db
			.insert(sessions)
			.values({ tokenHash: 'sesion-secreta', expiresAt: Date.now() + 1000, adminId: 1 })
			.run();
		const backup = exportBackup(connection, '0.1.0');
		const json = JSON.stringify(backup);
		expect(backup.version).toBe(1);
		expect(backup.catalog.filaments[0]).toMatchObject({
			id: item.id,
			code: 'FIL-001',
			notes: 'Muestra física'
		});
		expect(backup.counters).toEqual([{ name: 'filament', lastValue: 1 }]);
		expect(json).not.toContain('hash-secreto');
		expect(json).not.toContain('sesion-secreta');
		expect(json).not.toContain('passwordHash');
	});
});

describe('validación y restauración', () => {
	it('rechaza JSON inválido, versiones incompatibles y relaciones rotas', () => {
		expect(() => parseBackup('{')).toThrow('JSON válido');
		const backup = exportBackup(connection, '0.1.0');
		expect(() => parseBackup({ ...backup, version: 2 })).toThrow('no es compatible');
		const broken = structuredClone(backup) as Backup;
		broken.catalog.families.push({ id: 99, manufacturerId: 999, name: 'Huérfana' });
		expect(() => parseBackup(broken)).toThrow('fabricante inexistente');
	});

	it('reemplaza el catálogo completo y conserva cuenta y sesiones', () => {
		seedCatalog(connection);
		const backup = exportBackup(connection, '0.1.0');
		connection.db.delete(filaments).run();
		connection.db.delete(families).run();
		connection.db.delete(manufacturers).run();
		connection.db.delete(materials).run();
		connection.db.delete(finishes).run();
		connection.db.delete(counters).run();
		seedCatalog(connection, ' antiguo');
		connection.db
			.insert(adminAccount)
			.values({ id: 1, username: 'admin', passwordHash: 'conservar' })
			.run();
		connection.db
			.insert(sessions)
			.values({ tokenHash: 'sesion', expiresAt: Date.now() + 1000, adminId: 1 })
			.run();

		restoreBackup(connection, backup);
		expect(connection.db.select().from(filaments).all()).toHaveLength(1);
		expect(connection.db.select().from(manufacturers).get()?.name).toBe('Bambu Lab');
		expect(connection.db.select().from(adminAccount).get()?.passwordHash).toBe('conservar');
		expect(connection.db.select().from(sessions).get()?.tokenHash).toBe('sesion');
	});

	it('revierte toda la sustitución si SQLite falla durante la importación', () => {
		seedCatalog(connection);
		const backup = exportBackup(connection, '0.1.0');
		connection.sqlite.exec(`
			CREATE TRIGGER prevent_restore BEFORE INSERT ON filaments
			BEGIN SELECT RAISE(ABORT, 'fallo controlado'); END;
		`);
		expect(() => restoreBackup(connection, backup)).toThrow('fallo controlado');
		expect(connection.db.select().from(filaments).get()?.code).toBe('FIL-001');
		expect(connection.db.select().from(manufacturers).get()?.name).toBe('Bambu Lab');
	});

	it('restaura el contador exacto y continúa con el siguiente identificador FIL', () => {
		seedCatalog(connection);
		connection.db
			.update(counters)
			.set({ lastValue: 42 })
			.where(eq(counters.name, 'filament'))
			.run();
		const backup = exportBackup(connection, '0.1.0');
		restoreBackup(connection, backup);
		const family = connection.db.select().from(families).get()!;
		const material = connection.db.select().from(materials).get()!;
		const finish = connection.db.select().from(finishes).get()!;
		expect(
			createFilament(connection, {
				familyId: family.id,
				materialId: material.id,
				finishId: finish.id,
				colorName: 'Azul',
				hexColor: '#0000FF'
			}).code
		).toBe('FIL-043');
	});

	it('no altera datos al recibir un archivo inválido', () => {
		seedCatalog(connection);
		expect(() => restoreBackup(connection, { version: 1 })).toThrow(BackupValidationError);
		expect(connection.db.select().from(filaments).get()?.code).toBe('FIL-001');
	});
});
