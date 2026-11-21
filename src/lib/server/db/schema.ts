import { sql } from 'drizzle-orm';
import { check, index, integer, sqliteTable, text, uniqueIndex } from 'drizzle-orm/sqlite-core';

export const manufacturers = sqliteTable(
	'manufacturers',
	{
		id: integer().primaryKey(),
		name: text().notNull()
	},
	(t) => [
		uniqueIndex('manufacturers_name_unique').on(sql`casefold(${t.name})`),
		check('manufacturer_name_required', sql`length(trim(${t.name})) > 0`)
	]
);
export const materials = sqliteTable(
	'materials',
	{
		id: integer().primaryKey(),
		name: text().notNull()
	},
	(t) => [
		uniqueIndex('materials_name_unique').on(sql`casefold(${t.name})`),
		check('material_name_required', sql`length(trim(${t.name})) > 0`)
	]
);
export const finishes = sqliteTable(
	'finishes',
	{
		id: integer().primaryKey(),
		name: text().notNull()
	},
	(t) => [
		uniqueIndex('finishes_name_unique').on(sql`casefold(${t.name})`),
		check('finish_name_required', sql`length(trim(${t.name})) > 0`)
	]
);
export const families = sqliteTable(
	'families',
	{
		id: integer().primaryKey(),
		manufacturerId: integer('manufacturer_id')
			.notNull()
			.references(() => manufacturers.id, { onDelete: 'restrict' }),
		name: text().notNull()
	},
	(t) => [
		uniqueIndex('families_manufacturer_name_unique').on(t.manufacturerId, sql`casefold(${t.name})`),
		check('family_name_required', sql`length(trim(${t.name})) > 0`)
	]
);
export const counters = sqliteTable(
	'counters',
	{
		name: text().primaryKey(),
		lastValue: integer('last_value').notNull().default(0)
	},
	(t) => [check('counter_nonnegative', sql`${t.lastValue} >= 0`)]
);
export const filaments = sqliteTable(
	'filaments',
	{
		id: text().primaryKey(),
		code: text().notNull().unique(),
		familyId: integer('family_id')
			.notNull()
			.references(() => families.id, { onDelete: 'restrict' }),
		materialId: integer('material_id')
			.notNull()
			.references(() => materials.id, { onDelete: 'restrict' }),
		finishId: integer('finish_id')
			.notNull()
			.references(() => finishes.id, { onDelete: 'restrict' }),
		colorName: text('color_name').notNull(),
		hexColor: text('hex_color').notNull(),
		externalId: text('external_id'),
		available: integer({ mode: 'boolean' }).notNull().default(true),
		notes: text(),
		createdAt: integer('created_at').notNull(),
		updatedAt: integer('updated_at').notNull()
	},
	(t) => [
		index('filaments_family_idx').on(t.familyId),
		index('filaments_material_idx').on(t.materialId),
		index('filaments_finish_idx').on(t.finishId),
		index('filaments_created_idx').on(t.createdAt),
		check('filament_name_required', sql`length(trim(${t.colorName})) > 0`),
		check(
			'hex_format',
			sql`length(${t.hexColor}) = 7 AND substr(${t.hexColor}, 1, 1) = '#' AND substr(${t.hexColor}, 2) NOT GLOB '*[^0-9A-F]*'`
		),
		check('availability_boolean', sql`${t.available} IN (0,1)`),
		check(
			'code_format',
			sql`substr(${t.code},1,4) = 'FIL-' AND length(${t.code}) >= 7 AND substr(${t.code},5) NOT GLOB '*[^0-9]*' AND cast(substr(${t.code},5) AS INTEGER) > 0`
		)
	]
);

export const adminAccount = sqliteTable(
	'admin_account',
	{
		id: integer().primaryKey(),
		passwordHash: text('password_hash').notNull(),
		username: text().notNull().default('admin')
	},
	(t) => [check('single_admin', sql`${t.id} = 1`)]
);
export const sessions = sqliteTable('sessions', {
	tokenHash: text('token_hash').primaryKey(),
	expiresAt: integer('expires_at').notNull(),
	adminId: integer('admin_id')
		.notNull()
		.references(() => adminAccount.id, { onDelete: 'cascade' })
});
export const setupTokens = sqliteTable('setup_tokens', {
	tokenHash: text('token_hash').primaryKey(),
	expiresAt: integer('expires_at').notNull()
});
export const loginAttempts = sqliteTable('login_attempts', {
	key: text().primaryKey(),
	count: integer().notNull(),
	resetsAt: integer('resets_at').notNull()
});
