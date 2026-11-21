import { randomBytes, createHash } from 'node:crypto';
import { hash, verify, argon2id } from 'argon2';
import { and, eq, lt } from 'drizzle-orm';
import { adminAccount, sessions, setupTokens, loginAttempts } from '../db/schema.js';
import { casefold, type Connection } from '../db/connection.js';
export const digest = (s: string) => createHash('sha256').update(s).digest('hex');
export const passwordValid = (s: string) => s.length >= 12 && s.length <= 200;
function validatedUsername(value: string) {
	const username = value.trim().normalize('NFC');
	if (!/^[\p{L}\p{N}][\p{L}\p{M}\p{N} ._-]{0,63}$/u.test(username))
		throw new Error(
			'Usa un nombre de hasta 64 caracteres con letras, números, espacios, puntos o guiones.'
		);
	return username;
}

export function getAdminUsername(c: Connection) {
	return c.db.select({ username: adminAccount.username }).from(adminAccount).get()?.username;
}

export function issueSetup(c: Connection) {
	if (c.db.select().from(adminAccount).get()) throw new Error('La cuenta ya existe.');
	const token = randomBytes(32).toString('hex');
	c.db.transaction((tx) => {
		tx.delete(setupTokens).run();
		tx.insert(setupTokens)
			.values({ tokenHash: digest(token), expiresAt: Date.now() + 30 * 60_000 })
			.run();
	});
	return token;
}
export async function setup(c: Connection, token: string, password: string, name = 'admin') {
	const username = validatedUsername(name);
	if (!passwordValid(password)) throw new Error('Usa entre 12 y 200 caracteres.');
	const initial = c.db
		.select()
		.from(setupTokens)
		.where(eq(setupTokens.tokenHash, digest(token)))
		.get();
	if (!initial || initial.expiresAt <= Date.now() || c.db.select().from(adminAccount).get())
		throw new Error('Enlace inválido o caducado. Genera uno nuevo desde la terminal.');
	const passwordHash = await hash(password, { type: argon2id });
	c.db.transaction(
		(tx) => {
			const entry = tx
				.select()
				.from(setupTokens)
				.where(eq(setupTokens.tokenHash, digest(token)))
				.get();
			if (!entry || entry.expiresAt <= Date.now() || tx.select().from(adminAccount).get())
				throw new Error('Enlace inválido o caducado. Genera uno nuevo desde la terminal.');
			tx.insert(adminAccount).values({ id: 1, passwordHash, username }).run();
			tx.delete(setupTokens).run();
		},
		{ behavior: 'immediate' }
	);
}
export function authenticate(c: Connection, token: string | undefined) {
	if (!token || token.length !== 64) return false;
	const s = c.db
		.select()
		.from(sessions)
		.where(eq(sessions.tokenHash, digest(token)))
		.get();
	if (!s) return false;
	if (s.expiresAt <= Date.now()) {
		c.db.delete(sessions).where(eq(sessions.tokenHash, s.tokenHash)).run();
		return false;
	}
	return true;
}
export function revoke(c: Connection, token: string) {
	c.db
		.delete(sessions)
		.where(eq(sessions.tokenHash, digest(token)))
		.run();
}
export function newSession(c: Connection) {
	const token = randomBytes(32).toString('hex');
	const expiresAt = Date.now() + 7 * 86400_000;
	c.db.delete(sessions).where(lt(sessions.expiresAt, Date.now())).run();
	c.db
		.insert(sessions)
		.values({ tokenHash: digest(token), expiresAt, adminId: 1 })
		.run();
	return { token, expiresAt };
}
export async function login(c: Connection, username: string, password: string, address: string) {
	const key = digest(address);
	const now = Date.now();
	const permitted = c.db.transaction(
		(tx) => {
			const a = tx.select().from(loginAttempts).where(eq(loginAttempts.key, key)).get();
			if (a && a.resetsAt > now && a.count >= 5) return false;
			tx.insert(loginAttempts)
				.values({ key, count: 1, resetsAt: now + 15 * 60_000 })
				.onConflictDoUpdate({
					target: loginAttempts.key,
					set: {
						count: a && a.resetsAt > now ? a.count + 1 : 1,
						resetsAt: a && a.resetsAt > now ? a.resetsAt : now + 15 * 60_000
					}
				})
				.run();
			return true;
		},
		{ behavior: 'immediate' }
	);
	if (!permitted) return 'Demasiados intentos. Espera 15 minutos.';
	const account = c.db.select().from(adminAccount).get();
	const invalid = 'Usuario o contraseña incorrectos.';
	if (!account || password.length > 200 || !(await verify(account.passwordHash, password)))
		return invalid;
	if (casefold(username) !== casefold(account.username)) return invalid;

	return c.db.transaction(
		(tx) => {
			const current = tx.select().from(adminAccount).get();
			if (current?.passwordHash !== account.passwordHash || current.username !== account.username)
				return invalid;
			tx.delete(loginAttempts).where(eq(loginAttempts.key, key)).run();
			return newSession(c);
		},
		{ behavior: 'immediate' }
	);
}

export async function changeUsername(c: Connection, name: string, password: string) {
	const username = validatedUsername(name);
	const account = c.db.select().from(adminAccount).get();
	if (!account || password.length > 200 || !(await verify(account.passwordHash, password)))
		throw new Error('Comprueba la contraseña actual.');
	return c.db.transaction(
		(tx) => {
			const result = tx
				.update(adminAccount)
				.set({ username })
				.where(
					and(
						eq(adminAccount.id, account.id),
						eq(adminAccount.passwordHash, account.passwordHash),
						eq(adminAccount.username, account.username)
					)
				)
				.run();
			if (!result.changes) throw new Error('La cuenta cambió. Vuelve a intentarlo.');
			tx.delete(sessions).run();
		},
		{ behavior: 'immediate' }
	);
}

export async function changePassword(c: Connection, current: string, next: string) {
	const account = c.db.select().from(adminAccount).get();
	if (
		!account ||
		current.length > 200 ||
		!passwordValid(next) ||
		!(await verify(account.passwordHash, current))
	)
		throw new Error(
			'Comprueba la contraseña actual y usa entre 12 y 200 caracteres para la nueva.'
		);
	const passwordHash = await hash(next, { type: argon2id });
	c.db.transaction((tx) => {
		const updated = tx
			.update(adminAccount)
			.set({ passwordHash })
			.where(and(eq(adminAccount.id, 1), eq(adminAccount.passwordHash, account.passwordHash)))
			.run();
		if (!updated.changes) throw new Error('La cuenta cambió. Vuelve a intentarlo.');
		tx.delete(sessions).run();
	});
}

// Recovery tokens use a separate hash namespace: setup links cannot reset an account.
export function issuePasswordReset(c: Connection) {
	if (!c.db.select().from(adminAccount).get())
		throw new Error('No existe una cuenta. Ejecuta npm run admin:setup.');
	const token = randomBytes(32).toString('hex');
	c.db.transaction((tx) => {
		tx.delete(setupTokens).run();
		tx.insert(setupTokens)
			.values({ tokenHash: 'reset:' + digest(token), expiresAt: Date.now() + 30 * 60_000 })
			.run();
	});
	return token;
}
export function recoveryUsername(c: Connection, token: string) {
	if (token.length !== 64) return undefined;
	const entry = c.db
		.select()
		.from(setupTokens)
		.where(eq(setupTokens.tokenHash, 'reset:' + digest(token)))
		.get();
	return entry && entry.expiresAt > Date.now() ? getAdminUsername(c) : undefined;
}

export async function resetPassword(c: Connection, token: string, password: string) {
	if (!passwordValid(password)) throw new Error('Usa entre 12 y 200 caracteres.');
	const tokenHash = 'reset:' + digest(token);
	const initial = c.db.select().from(setupTokens).where(eq(setupTokens.tokenHash, tokenHash)).get();
	if (!initial || initial.expiresAt <= Date.now() || !c.db.select().from(adminAccount).get())
		throw new Error('Enlace inválido o caducado. Genera uno nuevo desde la terminal.');
	const passwordHash = await hash(password, { type: argon2id });
	c.db.transaction(
		(tx) => {
			const entry = tx.select().from(setupTokens).where(eq(setupTokens.tokenHash, tokenHash)).get();
			if (!entry || entry.expiresAt <= Date.now() || !tx.select().from(adminAccount).get())
				throw new Error('Enlace inválido o caducado. Genera uno nuevo desde la terminal.');
			tx.update(adminAccount).set({ passwordHash }).where(eq(adminAccount.id, 1)).run();
			tx.delete(sessions).run();
			tx.delete(setupTokens).run();
			tx.delete(loginAttempts).run();
		},
		{ behavior: 'immediate' }
	);
}
