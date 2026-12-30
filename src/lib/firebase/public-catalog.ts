import {
	collection,
	doc,
	getDocFromServer,
	getDocsFromServer,
	type Firestore
} from 'firebase/firestore';
import { casefold, paginateCatalog, parseCatalogQuery, type Filament } from '../catalog/search.js';
import { getFirestoreFilament } from './catalog.js';
import {
	catalogEntry,
	catalogId,
	familyDocument,
	filamentCode,
	firestoreFilamentDocument
} from './model.js';

import type { CatalogKind, CatalogReferences } from '../catalog/admin.js';

type StoredFilament = NonNullable<Awaited<ReturnType<typeof getFirestoreFilament>>>;
type CatalogFilament = Filament & {
	manufacturerId: string;
	familyId: string;
	materialId: string;
	finishId: string;
};
type PublicCatalog = { items: CatalogFilament[]; options: CatalogReferences<string> };

type PublicCollection = CatalogKind | 'filaments';
type CollectionRequest = ReturnType<typeof getDocsFromServer>;
type CatalogCache = {
	catalog?: Promise<PublicCatalog>;
	collections: Map<PublicCollection, CollectionRequest>;
};
const caches = new WeakMap<Firestore, CatalogCache>();

export function invalidatePublicCatalog(db: Firestore, ...changed: PublicCollection[]) {
	const cache = caches.get(db);
	if (!cache) return;
	delete cache.catalog;
	for (const kind of changed) cache.collections.delete(kind);
}

export function getPublicCatalog(db: Firestore) {
	let cache = caches.get(db);
	if (!cache) {
		cache = { collections: new Map() };
		caches.set(db, cache);
	}
	if (cache.catalog) return cache.catalog;
	const current = cache;
	const request = loadPublicCatalog(db, current).catch((error: unknown) => {
		// Retry an invalid collection or relation without evicting a newer request.
		if (current.catalog === request) caches.delete(db);
		throw error;
	});
	cache.catalog = request;
	return request;
}

async function loadPublicCatalog(db: Firestore, cache: CatalogCache): Promise<PublicCatalog> {
	function read(kind: PublicCollection) {
		let request = cache.collections.get(kind);
		if (!request) {
			request = getDocsFromServer(collection(db, kind));
			cache.collections.set(kind, request);
		}
		return request;
	}
	const [filaments, manufacturers, families, materials, finishes] = await Promise.all([
		read('filaments'),
		read('manufacturers'),
		read('families'),
		read('materials'),
		read('finishes')
	]);
	const options = {
		manufacturers: manufacturers.docs.map((doc) => ({
			id: doc.id,
			...catalogEntry.parse(doc.data())
		})),
		families: families.docs.map((doc) => ({ id: doc.id, ...familyDocument.parse(doc.data()) })),
		materials: materials.docs.map((doc) => ({ id: doc.id, ...catalogEntry.parse(doc.data()) })),
		finishes: finishes.docs.map((doc) => ({ id: doc.id, ...catalogEntry.parse(doc.data()) }))
	};
	for (const entries of Object.values(options)) {
		entries.sort((a, b) => a.name.localeCompare(b.name, 'es'));
	}
	const manufacturersById = new Map(options.manufacturers.map((entry) => [entry.id, entry.name]));
	const familiesById = new Map(options.families.map((entry) => [entry.id, entry]));
	const materialsById = new Map(options.materials.map((entry) => [entry.id, entry.name]));
	const finishesById = new Map(options.finishes.map((entry) => [entry.id, entry.name]));

	const items = filaments.docs.map((document) => {
		const item = {
			...firestoreFilamentDocument.parse(document.data()),
			code: filamentCode.parse(document.id)
		};
		const family = familiesById.get(item.familyId);
		const manufacturer = family && manufacturersById.get(family.manufacturerId);
		const material = materialsById.get(item.materialId);
		const finish = finishesById.get(item.finishId);
		if (!family || !manufacturer || !material || !finish) {
			throw new Error(`Faltan referencias del filamento ${item.code}.`);
		}
		return {
			...filamentDetails(item, { manufacturer, family: family.name, material, finish }),
			manufacturerId: family.manufacturerId,
			familyId: item.familyId,
			materialId: item.materialId,
			finishId: item.finishId
		};
	});
	return { items, options };
}

export function searchPublicCatalog(catalog: PublicCatalog, params: URLSearchParams) {
	const query = parseCatalogQuery(params, (value) => catalogId.safeParse(value).data);
	const needle = casefold(query.q);
	const matches = (ids: string[], value: string) => ids.length === 0 || ids.includes(value);
	const rows = catalog.items.filter(
		(item) =>
			matches(query.manufacturer, item.manufacturerId) &&
			matches(query.family, item.familyId) &&
			matches(query.material, item.materialId) &&
			matches(query.finish, item.finishId) &&
			matches(query.available, item.available ? '1' : '0') &&
			(!needle ||
				[
					item.code,
					item.externalId,
					item.manufacturer,
					item.material,
					item.family,
					item.colorName
				].some((field) => field !== null && casefold(field).includes(needle)))
	);
	return {
		query,
		options: catalog.options,
		catalogTotal: catalog.items.length,
		...paginateCatalog(rows, query)
	};
}

export async function getPublicFilament(db: Firestore, code: string): Promise<Filament | null> {
	const catalog = caches.has(db) ? await getPublicCatalog(db).catch(() => undefined) : undefined;
	if (catalog) return catalog.items.find((item) => item.code === code) ?? null;

	const item = await getFirestoreFilament(db, code);
	if (!item) return null;

	const [familySnapshot, material, finish] = await Promise.all([
		getDocFromServer(doc(db, 'families', item.familyId)),
		catalogName(db, 'materials', item.materialId),
		catalogName(db, 'finishes', item.finishId)
	]);
	const { name: family, manufacturerId } = familyDocument.parse(familySnapshot.data());
	const manufacturer = await catalogName(db, 'manufacturers', manufacturerId);
	return filamentDetails(item, { manufacturer, family, material, finish });
}

function filamentDetails(
	item: StoredFilament,
	names: Pick<Filament, 'manufacturer' | 'family' | 'material' | 'finish'>
): Filament {
	return {
		code: item.code,
		colorName: item.colorName,
		hexColor: item.hexColor,
		externalId: item.externalId,
		printTempMinC: item.printTempMinC,
		printTempMaxC: item.printTempMaxC,
		dryingTempC: item.dryingTempC,
		dryingHours: item.dryingHours,
		available: item.available,
		notes: item.notes,
		createdAt: item.createdAt.toMillis(),
		updatedAt: item.updatedAt.toMillis(),
		...names
	};
}

async function catalogName(db: Firestore, collection: string, id: string) {
	const snapshot = await getDocFromServer(doc(db, collection, id));
	return catalogEntry.parse(snapshot.data()).name;
}
