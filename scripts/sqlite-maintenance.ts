import Database from 'better-sqlite3';
import { readMigrationFiles } from 'drizzle-orm/migrator';
import { createHash } from 'node:crypto';
import {
	chmodSync,
	copyFileSync,
	existsSync,
	constants,
	linkSync,
	lstatSync,
	mkdirSync,
	readFileSync,
	renameSync,
	rmSync,
	statSync,
	writeFileSync
} from 'node:fs';
import { basename, dirname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

export const SQLITE_BACKUP_FORMAT = 'filbase-sqlite-backup';
export const SQLITE_BACKUP_FORMAT_VERSION = 1;

export type BackupMetadata = {
	format: typeof SQLITE_BACKUP_FORMAT;
	formatVersion: typeof SQLITE_BACKUP_FORMAT_VERSION;
	createdAt: string;
	appVersion: string;
	source: string;
	sqliteVersion: string;
	schema: { migrations: Array<{ id: number; hash: string; createdAt: number }> };
	databaseFile: string;
	sha256: string;
	size: number;
	integrityCheck: 'ok';
};

function assertRegularFile(path: string) {
	const stat = lstatSync(path);
	if (!stat.isFile()) throw new Error(`No es un archivo regular: ${path}`);
}

function sha256(path: string) {
	return createHash('sha256').update(readFileSync(path)).digest('hex');
}

function migrations(database: Database.Database) {
	const table = database
		.prepare(
			"SELECT name FROM sqlite_master WHERE type = 'table' AND name = '__drizzle_migrations'"
		)
		.get();
	if (!table) return [];
	return database
		.prepare('SELECT id, hash, created_at AS createdAt FROM __drizzle_migrations ORDER BY id')
		.all() as Array<{ id: number; hash: string; createdAt: number }>;
}

function verifyOpenDatabase(database: Database.Database) {
	database.function('casefold', { deterministic: true }, (value) =>
		String(value).normalize('NFC').trim().toLocaleLowerCase('es')
	);
	const integrity = database.pragma('integrity_check') as Array<{ integrity_check: string }>;
	if (integrity.length !== 1 || integrity[0]?.integrity_check !== 'ok') {
		throw new Error(`SQLite integrity_check falló: ${JSON.stringify(integrity)}`);
	}
	const foreignKeys = database.pragma('foreign_key_check') as unknown[];
	if (foreignKeys.length)
		throw new Error('SQLite foreign_key_check encontró relaciones inválidas.');
}

export function readMetadata(metadataPath: string): BackupMetadata {
	const value = JSON.parse(readFileSync(metadataPath, 'utf8')) as Partial<BackupMetadata>;
	if (
		value.format !== SQLITE_BACKUP_FORMAT ||
		value.formatVersion !== SQLITE_BACKUP_FORMAT_VERSION ||
		!value.createdAt ||
		!value.appVersion ||
		!value.databaseFile ||
		!value.sha256
	) {
		throw new Error('Los metadatos no tienen un formato de respaldo FILBASE compatible.');
	}
	return value as BackupMetadata;
}

export function verifyBackup(databasePath: string, metadataPath = `${databasePath}.json`) {
	assertRegularFile(databasePath);
	assertRegularFile(metadataPath);
	for (const suffix of ['-wal', '-shm', '-journal']) {
		if (existsSync(databasePath + suffix))
			throw new Error('El respaldo contiene archivos auxiliares SQLite.');
	}
	const metadata = readMetadata(metadataPath);
	if (basename(databasePath) !== metadata.databaseFile)
		throw new Error('Los metadatos corresponden a otro archivo de base de datos.');
	if (statSync(databasePath).size !== metadata.size)
		throw new Error('El tamaño del respaldo no coincide con sus metadatos.');
	if (sha256(databasePath) !== metadata.sha256)
		throw new Error('El SHA-256 del respaldo no coincide con sus metadatos.');
	const database = new Database(databasePath, { readonly: true, fileMustExist: true });
	try {
		verifyOpenDatabase(database);
		const stored = JSON.stringify(metadata.schema.migrations);
		if (JSON.stringify(migrations(database)) !== stored)
			throw new Error('El esquema SQLite no coincide con los metadatos del respaldo.');
	} finally {
		database.close();
	}
	return metadata;
}

export async function createBackup(options: {
	databasePath: string;
	backupDirectory: string;
	appVersion: string;
	now?: Date;
}) {
	const databasePath = resolve(options.databasePath);
	assertRegularFile(databasePath);
	const backupDirectory = resolve(options.backupDirectory);
	mkdirSync(backupDirectory, { recursive: true, mode: 0o700 });
	chmodSync(backupDirectory, 0o700);
	const createdAt = (options.now ?? new Date()).toISOString();
	const stamp = createdAt.replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
	const databaseFile = `filbase-${options.appVersion}-${stamp}.db`;
	const target = join(backupDirectory, databaseFile);
	const metadataPath = `${target}.json`;
	if (existsSync(target) || existsSync(metadataPath))
		throw new Error('El respaldo ya existe; no se sobrescribirá.');

	const source = new Database(databasePath, { fileMustExist: true });
	let sqliteVersion = '';
	let schemaMigrations: BackupMetadata['schema']['migrations'] = [];
	try {
		sqliteVersion = (
			source.prepare('SELECT sqlite_version() AS version').get() as { version: string }
		).version;
		schemaMigrations = migrations(source);
		await source.backup(target);
	} catch (error) {
		rmSync(target, { force: true });
		throw error;
	} finally {
		source.close();
	}

	try {
		chmodSync(target, 0o600);
		const copy = new Database(target, { fileMustExist: true });
		try {
			copy.pragma('journal_mode = DELETE');
			verifyOpenDatabase(copy);
		} finally {
			copy.close();
		}
		const metadata: BackupMetadata = {
			format: SQLITE_BACKUP_FORMAT,
			formatVersion: SQLITE_BACKUP_FORMAT_VERSION,
			createdAt,
			appVersion: options.appVersion,
			source: basename(databasePath),
			sqliteVersion,
			schema: { migrations: schemaMigrations },
			databaseFile,
			sha256: sha256(target),
			size: statSync(target).size,
			integrityCheck: 'ok'
		};
		writeFileSync(metadataPath, `${JSON.stringify(metadata, null, 2)}\n`, {
			mode: 0o600,
			flag: 'wx'
		});
		verifyBackup(target, metadataPath);
		return { databasePath: target, metadataPath, metadata };
	} catch (error) {
		rmSync(target, { force: true });
		rmSync(metadataPath, { force: true });
		throw error;
	}
}

function assertInside(path: string, directory: string) {
	const resolvedPath = resolve(path);
	const resolvedDirectory = resolve(directory);
	if (!resolvedPath.startsWith(`${resolvedDirectory}${sep}`))
		throw new Error('El respaldo debe estar dentro del directorio de respaldos configurado.');
}

export function restoreBackup(options: {
	backupPath: string;
	backupDirectory: string;
	databasePath: string;
	appVersion: string;
	appStopped: boolean;
	now?: Date;
}) {
	if (!options.appStopped)
		throw new Error('La restauración requiere confirmar que FILBASE está detenido.');
	assertInside(options.backupPath, options.backupDirectory);
	const backupPath = resolve(options.backupPath);
	const metadata = verifyBackup(backupPath);
	if (metadata.appVersion !== options.appVersion) {
		throw new Error(
			`El respaldo requiere FILBASE ${metadata.appVersion}; se proporcionó ${options.appVersion}.`
		);
	}

	const databasePath = resolve(options.databasePath);
	mkdirSync(dirname(databasePath), { recursive: true });
	const stamp = (options.now ?? new Date())
		.toISOString()
		.replace(/[-:]/g, '')
		.replace(/\.\d{3}Z$/, 'Z');
	const temporary = `${databasePath}.restore-${stamp}.tmp`;
	const displaced = `${databasePath}.pre-restore-${stamp}`;
	if (existsSync(temporary) || existsSync(displaced))
		throw new Error('Ya existe un archivo de recuperación con ese nombre.');

	const moved: Array<[string, string]> = [];
	let preserved = false;
	try {
		copyFileSync(backupPath, temporary, constants.COPYFILE_EXCL);
		chmodSync(temporary, 0o600);
		if (sha256(temporary) !== metadata.sha256) throw new Error('La copia temporal cambió.');
		if (existsSync(databasePath)) {
			linkSync(databasePath, displaced);
			preserved = true;
		}
		for (const suffix of ['-wal', '-shm', '-journal']) {
			const original = databasePath + suffix;
			if (!existsSync(original)) continue;
			assertRegularFile(original);
			const saved = displaced + suffix;
			if (existsSync(saved)) throw new Error(`Ya existe ${saved}.`);
			renameSync(original, saved);
			moved.push([original, saved]);
		}
		// Último paso modificador: si falla, la base original permanece en su ruta.
		renameSync(temporary, databasePath);
	} catch (error) {
		try {
			for (const [original, saved] of moved.reverse()) renameSync(saved, original);
		} catch {
			throw new Error(
				`No arrancar FILBASE: no se pudieron devolver los auxiliares. Revise ${displaced} y ${databasePath}.`
			);
		}
		rmSync(temporary, { force: true });
		throw error;
	}
	return { databasePath, displacedPath: preserved ? displaced : null, metadata };
}

async function main() {
	const [command, ...args] = process.argv.slice(2);
	const value = (name: string) => {
		const index = args.indexOf(name);
		if (index < 0 || !args[index + 1]) throw new Error(`Falta ${name}.`);
		return args[index + 1];
	};
	if (command === 'backup') {
		const result = await createBackup({
			databasePath: value('--database'),
			backupDirectory: value('--backup-directory'),
			appVersion: value('--app-version')
		});
		console.log(JSON.stringify(result));
		return;
	}
	if (command === 'verify') {
		console.log(JSON.stringify(verifyBackup(value('--backup'))));
		return;
	}
	if (command === 'restore' || command === 'verify-compatible') {
		const backup = value('--backup');
		const actual = verifyBackup(backup).schema.migrations.map(({ hash, createdAt }) => [
			hash,
			createdAt
		]);
		const expected = readMigrationFiles({ migrationsFolder: 'drizzle' }).map(
			({ hash, folderMillis }) => [hash, folderMillis]
		);
		if (JSON.stringify(actual) !== JSON.stringify(expected))
			throw new Error('Las migraciones del respaldo no coinciden con la imagen seleccionada.');
		if (command === 'verify-compatible') return;
		const result = restoreBackup({
			backupPath: backup,
			backupDirectory: value('--backup-directory'),
			databasePath: value('--database'),
			appVersion: value('--app-version'),
			appStopped: process.env.FILBASE_APP_STOPPED === '1'
		});
		console.log(JSON.stringify(result));
		return;
	}
	throw new Error('Uso: sqlite-maintenance.ts <backup|verify|restore> [opciones]');
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
	main().catch((error) => {
		console.error(error instanceof Error ? error.message : String(error));
		process.exitCode = 1;
	});
}
