import { asc } from 'drizzle-orm';
import { z } from 'zod';
import type { Connection } from '../db/connection.js';
import { counters, families, filaments, finishes, manufacturers, materials } from '../db/schema.js';

export const BACKUP_FORMAT = 'filbase-backup';
export const BACKUP_VERSION = 1;

const namedCatalog = z
	.object({ id: z.number().int().positive(), name: z.string().trim().min(1).max(200) })
	.strict();
const family = namedCatalog.extend({ manufacturerId: z.number().int().positive() }).strict();
const filament = z
	.object({
		id: z.string().min(1).max(200),
		code: z.string().regex(/^FIL-\d{3,}$/),
		familyId: z.number().int().positive(),
		materialId: z.number().int().positive(),
		finishId: z.number().int().positive(),
		colorName: z.string().trim().min(1).max(200),
		hexColor: z.string().regex(/^#[0-9A-F]{6}$/),
		externalId: z.string().max(200).nullable(),
		available: z.boolean(),
		notes: z.string().nullable(),
		createdAt: z.number().int().nonnegative(),
		updatedAt: z.number().int().nonnegative()
	})
	.strict();
const counter = z
	.object({ name: z.string().trim().min(1).max(100), lastValue: z.number().int().nonnegative() })
	.strict();

export const backupSchema = z
	.object({
		format: z.literal(BACKUP_FORMAT),
		version: z.literal(BACKUP_VERSION),
		exportedAt: z.string().datetime({ offset: true }),
		appVersion: z.string().min(1).max(100),
		catalog: z
			.object({
				manufacturers: z.array(namedCatalog),
				families: z.array(family),
				materials: z.array(namedCatalog),
				finishes: z.array(namedCatalog),
				filaments: z.array(filament)
			})
			.strict(),
		counters: z.array(counter)
	})
	.strict();

export type Backup = z.infer<typeof backupSchema>;
export type BackupSummary = ReturnType<typeof summarizeBackup>;

export class BackupValidationError extends Error {
	constructor(message: string) {
		super(message);
		this.name = 'BackupValidationError';
	}
}

function assertUnique<T>(items: T[], value: (item: T) => string | number, label: string) {
	const seen = new Set<string | number>();
	for (const item of items) {
		const key = value(item);
		if (seen.has(key)) throw new BackupValidationError(`El respaldo contiene ${label} duplicados.`);
		seen.add(key);
	}
}

function validateIntegrity(backup: Backup) {
	const { catalog } = backup;
	assertUnique(catalog.manufacturers, (item) => item.id, 'identificadores de fabricante');
	assertUnique(catalog.materials, (item) => item.id, 'identificadores de material');
	assertUnique(catalog.finishes, (item) => item.id, 'identificadores de acabado');
	assertUnique(catalog.families, (item) => item.id, 'identificadores de familia');
	assertUnique(catalog.filaments, (item) => item.id, 'identificadores técnicos de filamento');
	assertUnique(catalog.filaments, (item) => item.code, 'códigos FIL');
	assertUnique(backup.counters, (item) => item.name, 'contadores');
	const folded = (value: string) => value.normalize('NFC').trim().toLocaleLowerCase('es');
	assertUnique(catalog.manufacturers, (item) => folded(item.name), 'nombres de fabricante');
	assertUnique(catalog.materials, (item) => folded(item.name), 'nombres de material');
	assertUnique(catalog.finishes, (item) => folded(item.name), 'nombres de acabado');
	assertUnique(
		catalog.families,
		(item) => `${item.manufacturerId}:${folded(item.name)}`,
		'nombres de familia dentro de un fabricante'
	);

	const manufacturerIds = new Set(catalog.manufacturers.map((item) => item.id));
	const materialIds = new Set(catalog.materials.map((item) => item.id));
	const finishIds = new Set(catalog.finishes.map((item) => item.id));
	const familyIds = new Set(catalog.families.map((item) => item.id));
	if (catalog.families.some((item) => !manufacturerIds.has(item.manufacturerId)))
		throw new BackupValidationError('Una familia referencia un fabricante inexistente.');
	if (
		catalog.filaments.some(
			(item) =>
				!familyIds.has(item.familyId) ||
				!materialIds.has(item.materialId) ||
				!finishIds.has(item.finishId)
		)
	)
		throw new BackupValidationError('Un filamento contiene una relación inexistente.');

	const filamentCounter = backup.counters.find((item) => item.name === 'filament');
	const highestCode = catalog.filaments.reduce(
		(max, item) => Math.max(max, Number(item.code.slice(4))),
		0
	);
	if (!filamentCounter)
		throw new BackupValidationError('Falta el contador de numeración de filamentos.');
	if (filamentCounter.lastValue < highestCode)
		throw new BackupValidationError('El contador de filamentos es menor que un código incluido.');
	if (catalog.filaments.some((item) => item.updatedAt < item.createdAt))
		throw new BackupValidationError('Un filamento tiene metadatos de fecha inconsistentes.');
}

export function parseBackup(input: unknown): Backup {
	let parsed: unknown = input;
	if (typeof input === 'string') {
		try {
			parsed = JSON.parse(input);
		} catch {
			throw new BackupValidationError('El archivo no contiene JSON válido.');
		}
	}
	const result = backupSchema.safeParse(parsed);
	if (!result.success) {
		const version =
			typeof parsed === 'object' && parsed !== null && 'version' in parsed
				? (parsed as { version?: unknown }).version
				: undefined;
		if (version !== undefined && version !== BACKUP_VERSION)
			throw new BackupValidationError(
				`La versión ${String(version)} no es compatible con esta aplicación.`
			);
		throw new BackupValidationError('El archivo no tiene el formato de respaldo esperado.');
	}
	validateIntegrity(result.data);
	return result.data;
}

export function summarizeBackup(backup: Backup) {
	return {
		exportedAt: backup.exportedAt,
		appVersion: backup.appVersion,
		manufacturers: backup.catalog.manufacturers.length,
		families: backup.catalog.families.length,
		materials: backup.catalog.materials.length,
		finishes: backup.catalog.finishes.length,
		filaments: backup.catalog.filaments.length,
		lastFilamentNumber: backup.counters.find((item) => item.name === 'filament')?.lastValue ?? 0
	};
}

export function exportBackup(connection: Connection, appVersion: string): Backup {
	const backup: Backup = {
		format: BACKUP_FORMAT,
		version: BACKUP_VERSION,
		exportedAt: new Date().toISOString(),
		appVersion,
		catalog: {
			manufacturers: connection.db
				.select()
				.from(manufacturers)
				.orderBy(asc(manufacturers.id))
				.all(),
			families: connection.db.select().from(families).orderBy(asc(families.id)).all(),
			materials: connection.db.select().from(materials).orderBy(asc(materials.id)).all(),
			finishes: connection.db.select().from(finishes).orderBy(asc(finishes.id)).all(),
			filaments: connection.db.select().from(filaments).orderBy(asc(filaments.code)).all()
		},
		counters: connection.db.select().from(counters).orderBy(asc(counters.name)).all()
	};
	// An empty catalog still needs the counter required for future numbering continuity.
	if (!backup.counters.some((item) => item.name === 'filament'))
		backup.counters.push({ name: 'filament', lastValue: 0 });
	return parseBackup(backup);
}

export function restoreBackup(connection: Connection, input: unknown) {
	const backup = parseBackup(input);
	connection.db.transaction(
		(tx) => {
			tx.delete(filaments).run();
			tx.delete(families).run();
			tx.delete(manufacturers).run();
			tx.delete(materials).run();
			tx.delete(finishes).run();
			tx.delete(counters).run();
			if (backup.catalog.manufacturers.length)
				tx.insert(manufacturers).values(backup.catalog.manufacturers).run();
			if (backup.catalog.materials.length)
				tx.insert(materials).values(backup.catalog.materials).run();
			if (backup.catalog.finishes.length) tx.insert(finishes).values(backup.catalog.finishes).run();
			if (backup.catalog.families.length) tx.insert(families).values(backup.catalog.families).run();
			if (backup.catalog.filaments.length)
				tx.insert(filaments).values(backup.catalog.filaments).run();
			tx.insert(counters).values(backup.counters).run();
			const violations = connection.sqlite.pragma('foreign_key_check') as unknown[];
			if (violations.length) throw new Error('La verificación final de relaciones falló.');
		},
		{ behavior: 'immediate' }
	);
	return summarizeBackup(backup);
}
