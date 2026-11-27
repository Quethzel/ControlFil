import { collection, doc, type Firestore } from 'firebase/firestore';
import { z } from 'zod';
import { catalogKinds, type CatalogKind } from '../catalog/admin.js';
import { casefold } from '../catalog/search.js';
import { catalogId } from './model.js';
import { invalidatePublicCatalog } from './public-catalog.js';
import { runAdminTransaction, type AdminTransaction } from './admin-transaction.js';

export const catalogKind = z.enum(catalogKinds);
export const catalogName = z
	.string()
	.transform((name) => name.normalize('NFC').trim())
	.pipe(
		z
			.string()
			.min(1, 'Escribe un nombre.')
			.max(200, 'Usa un nombre de hasta 200 caracteres.')
			.regex(
				/^[ -~¡-¬®-ÿ–—‘’“”]+$/u,
				'El nombre contiene caracteres que Firestore no puede verificar.'
			)
	);
type CatalogData = { name: string; manufacturerId?: string };
type Usage = { count: number; childId: string | null; delta: -1 | 0 | 1 };
type ReferenceChange = { kind: CatalogKind; childId: string; before?: string; after?: string };

function nameRef(db: Firestore, kind: CatalogKind, data: CatalogData) {
	const bytes = new TextEncoder().encode(casefold(data.name));
	const key =
		'n' +
		Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0'))
			.join('')
			.toUpperCase();
	return doc(db, 'catalogNames', kind, 'scopes', data.manufacturerId ?? '-', 'entries', key);
}

function usageRef(db: Firestore, kind: CatalogKind, id: string) {
	return doc(db, 'catalogUsage', kind, 'entries', id);
}

export class AdminInputError extends Error {}

function missing() {
	return new AdminInputError('El valor ya no existe. Selecciona otro.');
}

// Collect writes until all transaction reads have completed, including inline catalog creation.
export function catalogChanges(db: Firestore, tx: AdminTransaction) {
	const creations = new Map<string, { kind: CatalogKind; id: string; data: CatalogData }>();
	const references: ReferenceChange[] = [];

	async function select(kind: CatalogKind, raw: string, manufacturerId?: string) {
		if (!raw.startsWith('new:')) {
			const id = catalogId.parse(raw);
			const entry = await tx.get(doc(db, kind, id));
			if (!entry.exists()) throw missing();
			if (kind === 'families' && entry.get('manufacturerId') !== manufacturerId) {
				throw new AdminInputError('Selecciona una familia del fabricante elegido.');
			}
			return id;
		}
		const name = catalogName.parse(raw.slice(4));
		const data = manufacturerId === undefined ? { name } : { name, manufacturerId };
		const existing = await tx.get(nameRef(db, kind, data));
		if (existing.exists()) return catalogId.parse(existing.get('id'));
		return add(kind, data);
	}

	function add(kind: CatalogKind, data: CatalogData) {
		const { id } = doc(collection(db, kind));
		creations.set(usageRef(db, kind, id).path, { kind, id, data });
		if (kind === 'families') change('manufacturers', id, undefined, data.manufacturerId);
		return id;
	}

	function change(kind: CatalogKind, childId: string, before?: string, after?: string) {
		if (before !== after) references.push({ kind, childId, before, after });
	}

	async function write() {
		const uses = new Map<string, Usage>();
		const adjustments = references.flatMap(({ kind, childId, before, after }) => [
			{ kind, childId, id: before, delta: -1 as const },
			{ kind, childId, id: after, delta: 1 as const }
		]);
		await Promise.all(
			adjustments.map(async ({ kind, childId, id, delta }) => {
				if (id === undefined) return;
				const ref = usageRef(db, kind, id);
				const count = creations.has(ref.path) ? 0 : (await tx.get(ref)).get('count');
				if (!Number.isSafeInteger(count) || count + delta < 0) throw missing();
				uses.set(ref.path, { count: count + delta, childId, delta });
			})
		);
		for (const [path, { id, kind, data }] of creations) {
			tx.set(doc(db, kind, id), data);
			tx.set(nameRef(db, kind, data), { id });
			if (!uses.has(path)) uses.set(path, { count: 0, childId: null, delta: 0 });
		}
		for (const [path, usage] of uses) tx.set(doc(db, path), usage);
		return [...creations.values()].map(({ kind }) => kind);
	}

	return { select, add, change, write };
}

export async function saveFirestoreCatalog(
	db: Firestore,
	kind: CatalogKind,
	input: { id?: string; name: string; manufacturerId?: string }
) {
	const name = catalogName.parse(input.name);
	const manufacturerId = kind === 'families' ? catalogId.parse(input.manufacturerId) : undefined;
	const data = manufacturerId === undefined ? { name } : { name, manufacturerId };
	const id = await runAdminTransaction(db, async (tx) => {
		const changes = catalogChanges(db, tx);
		const currentRef = input.id ? doc(db, kind, catalogId.parse(input.id)) : undefined;
		const current = currentRef ? await tx.get(currentRef) : undefined;
		if (current && !current.exists()) throw missing();
		const newName = nameRef(db, kind, data);
		const oldName = current && nameRef(db, kind, current.data() as CatalogData);
		if (oldName?.path !== newName.path && (await tx.get(newName)).exists()) {
			throw new AdminInputError('Ya existe un valor con ese nombre en este catálogo o fabricante.');
		}
		if (!currentRef || !current || !oldName) {
			const newId = changes.add(kind, data);
			await changes.write();
			return newId;
		}
		if (kind === 'families') {
			changes.change('manufacturers', current.id, current.get('manufacturerId'), manufacturerId);
		}
		await changes.write();
		if (oldName.path !== newName.path) {
			tx.delete(oldName);
			tx.set(newName, { id: current.id });
		}
		tx.set(currentRef, data);
		return current.id;
	});
	invalidatePublicCatalog(db, kind);
	return id;
}

export async function deleteFirestoreCatalog(db: Firestore, kind: CatalogKind, id: string) {
	await runAdminTransaction(db, async (tx) => {
		const ref = doc(db, kind, catalogId.parse(id));
		const usage = usageRef(db, kind, id);
		const [current, uses] = await Promise.all([tx.get(ref), tx.get(usage)]);
		if (!current.exists() || !uses.exists()) throw missing();
		if (uses.get('count') !== 0) throw new AdminInputError('No se puede eliminar un valor en uso.');
		const data = current.data() as CatalogData;
		const changes = catalogChanges(db, tx);
		if (kind === 'families') changes.change('manufacturers', id, data.manufacturerId);
		await changes.write();
		tx.delete(nameRef(db, kind, data));
		tx.delete(usage);
		tx.delete(ref);
	});
	invalidatePublicCatalog(db, kind);
}
