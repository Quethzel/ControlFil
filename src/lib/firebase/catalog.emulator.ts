import { afterAll, beforeAll, beforeEach, describe, expect, test, vi } from 'vitest';
import {
	assertFails,
	initializeTestEnvironment,
	type RulesTestEnvironment
} from '@firebase/rules-unit-testing';
import { deleteApp } from 'firebase/app';
import {
	deleteUser,
	GoogleAuthProvider,
	signInWithCredential,
	signOut,
	type User
} from 'firebase/auth';
import {
	collection,
	deleteDoc,
	doc,
	getDocFromServer,
	getDocsFromServer,
	setDoc,
	serverTimestamp,
	writeBatch,
	Timestamp,
	updateDoc,
	type Firestore
} from 'firebase/firestore';
import { observeFirebaseAccess, type FirebaseAccess } from './access.js';
import { getFirestoreFilament } from './catalog.js';
import { deleteFirestoreCatalog, saveFirestoreCatalog } from './admin-catalogs.js';
import {
	deleteFirestoreFilament,
	saveFirestoreFilament,
	setFirestoreAvailability
} from './admin-filaments.js';
import type { CatalogKind, FilamentFormValues } from '../catalog/admin.js';
import { connectEmulators, demoProjectId, firestoreEmulator } from './emulators.js';
import { getPublicCatalog, getPublicFilament, searchPublicCatalog } from './public-catalog.js';
import type {
	FamilyDocument,
	FinishDocument,
	ManufacturerDocument,
	MaterialDocument,
	NewFirestoreFilament
} from './model.js';

vi.mock('firebase/firestore', async (importOriginal) => {
	const firestore = await importOriginal<typeof import('firebase/firestore')>();
	return { ...firestore, getDocsFromServer: vi.fn(firestore.getDocsFromServer) };
});

const fixture = {
	familyId: 'demo-family',
	materialId: 'demo-pla',
	finishId: 'demo-matte',
	colorName: 'Verde de prueba',
	hexColor: '#a5b9ac'
} satisfies NewFirestoreFilament;

let environment: RulesTestEnvironment;
const adminUid = 'demo-admin';
const google = { email_verified: true, firebase: { sign_in_provider: 'google.com' } } as const;

function admin() {
	return environment.authenticatedContext(adminUid, google).firestore() as unknown as Firestore;
}

function uninvited() {
	return environment
		.authenticatedContext('demo-uninvited', google)
		.firestore() as unknown as Firestore;
}

const inlineValues = {
	manufacturerId: 'new:Fabricante ficticio',
	familyId: 'new:Familia ficticia',
	materialId: 'new:PLA de prueba',
	finishId: 'new:Mate de prueba',
	colorName: 'Verde de prueba',
	hexColor: '#a5b9ac',
	externalId: '',
	notes: ''
} satisfies FilamentFormValues;

function usage(db: Firestore, kind: CatalogKind, id: string) {
	return doc(db, 'catalogUsage', kind, 'entries', id);
}

function filamentFixture() {
	return {
		...fixture,
		id: crypto.randomUUID(),
		hexColor: '#A5B9AC',
		externalId: null,
		notes: null,
		available: true,
		createdAt: Timestamp.now(),
		updatedAt: Timestamp.now()
	};
}

function guest() {
	return environment.unauthenticatedContext().firestore() as unknown as Firestore;
}

function withTestFirestore(run: (db: Firestore) => Promise<void>) {
	return environment.withSecurityRulesDisabled((context) => {
		// The rules test SDK exposes a compat instance that modular SDK calls unwrap.
		return run(context.firestore() as unknown as Firestore);
	});
}

beforeAll(async () => {
	environment = await initializeTestEnvironment({
		projectId: demoProjectId,
		firestore: firestoreEmulator
	});
});

beforeEach(async () => {
	await environment.clearFirestore();
	await withTestFirestore((db) => setDoc(doc(db, 'administrators', adminUid), { enabled: true }));
});

async function seedPublicReferences() {
	await withTestFirestore(async (db) => {
		await Promise.all([
			setDoc(doc(db, 'manufacturers', 'demo-maker'), {
				name: 'Fabricante ficticio'
			} satisfies ManufacturerDocument),
			setDoc(doc(db, 'families', fixture.familyId), {
				name: 'Familia ficticia',
				manufacturerId: 'demo-maker'
			} satisfies FamilyDocument),
			setDoc(doc(db, 'materials', fixture.materialId), {
				name: 'PLA de prueba'
			} satisfies MaterialDocument),
			setDoc(doc(db, 'finishes', fixture.finishId), {
				name: 'Mate de prueba'
			} satisfies FinishDocument)
		]);
	});
}

afterAll(async () => {
	await environment?.cleanup();
});

describe('catálogo público de Firestore', () => {
	beforeEach(seedPublicReferences);
	test('distingue un catálogo vacío de una ficha inexistente', async () => {
		const db = guest();
		await expect(getPublicFilament(db, 'FIL-404')).resolves.toBeNull();
		await expect(getPublicFilament(db, 'fil-001')).resolves.toBeNull();
		const catalog = await getPublicCatalog(db);
		expect(searchPublicCatalog(catalog, new URLSearchParams('q=verde&page=3'))).toMatchObject({
			items: [],
			total: 0,
			catalogTotal: 0,
			page: 1,
			pages: 1
		});
	});

	test('busca, combina filtros y ordena globalmente antes de paginar usando la misma carga', async () => {
		await withTestFirestore(async (db) => {
			await Promise.all([
				setDoc(doc(db, 'manufacturers', 'demo-other'), { name: 'Marca alterna' }),
				setDoc(doc(db, 'families', 'demo-other-family'), {
					name: 'Serie alterna',
					manufacturerId: 'demo-other'
				}),
				setDoc(doc(db, 'materials', 'demo-petg'), { name: 'PETG de prueba' }),
				setDoc(doc(db, 'finishes', 'demo-gloss'), { name: 'Brillo de prueba' })
			]);
			await Promise.all(
				Array.from({ length: 14 }, (_, index) => {
					const alternate = index === 13;
					const code = index === 13 ? 'FIL-1000' : `FIL-${String(index + 1).padStart(3, '0')}`;
					return setDoc(doc(db, 'filaments', code), {
						...fixture,
						id: crypto.randomUUID(),
						familyId: alternate ? 'demo-other-family' : fixture.familyId,
						materialId: alternate ? 'demo-petg' : fixture.materialId,
						finishId: alternate ? 'demo-gloss' : fixture.finishId,
						colorName: alternate ? 'Ámbar ficticio' : `Verde ${code}`,
						hexColor: alternate ? '#FF8800' : index === 12 ? '#A5B9AC' : '#000000',
						externalId: alternate ? 'DEMO%_X' : null,
						notes: alternate ? 'Muestra imaginaria' : null,
						available: !alternate,
						createdAt: Timestamp.fromMillis(index),
						updatedAt: Timestamp.fromMillis(index + 100)
					});
				})
			);
		});
		const db = guest();
		const request = getPublicCatalog(db);
		expect(getPublicCatalog(db)).toBe(request);
		const catalog = await request;
		const search = (params = '') => searchPublicCatalog(catalog, new URLSearchParams(params));
		const codes = (params?: string) => search(params).items.map((item) => item.code);

		for (const params of [
			'q=A%CC%81MBAR',
			'q=DEMO%25_',
			'q=marca+alterna',
			'q=serie+alterna',
			'q=petg',
			'q=fil-1000',
			'manufacturer=demo-other',
			'family=demo-other-family',
			'material=demo-petg',
			'finish=demo-gloss',
			'available=0',
			'q=demo&manufacturer=demo-other&family=demo-other-family&material=demo-petg&finish=demo-gloss&available=0'
		]) {
			expect(codes(params), params).toEqual(['FIL-1000']);
		}
		expect(search('family=demo-family&available=0')).toMatchObject({ total: 0, catalogTotal: 14 });
		expect(
			search('manufacturer=demo-maker&manufacturer=demo-other&available=0&available=1').total
		).toBe(14);
		expect(codes()[0]).toBe('FIL-1000');
		expect(codes('sort=name').slice(0, 2)).toEqual(['FIL-1000', 'FIL-001']);
		expect(codes('sort=code')[0]).toBe('FIL-001');
		expect(codes('sort=code')).toHaveLength(12);
		expect(codes('sort=code&view=table&page=2')).toEqual(['FIL-013', 'FIL-1000']);
		expect(search('page=999')).toMatchObject({ page: 2, pages: 2, total: 14 });
		expect(codes('color=%23A5B9AC&sort=code')[0]).toBe('FIL-013');
		expect(codes('color=%23A5B9AC&available=0')).toEqual(['FIL-1000']);
		expect(search('color=no-hex').query.colorError).toBeTruthy();

		await withTestFirestore((writer) => deleteDoc(doc(writer, 'filaments', 'FIL-1000')));
		expect(getPublicCatalog(db)).toBe(request);
		await expect(getPublicFilament(db, 'FIL-1000')).resolves.toMatchObject({
			code: 'FIL-1000',
			manufacturer: 'Marca alterna',
			family: 'Serie alterna',
			material: 'PETG de prueba',
			finish: 'Brillo de prueba',
			hexColor: '#FF8800',
			externalId: 'DEMO%_X',
			notes: 'Muestra imaginaria',
			available: false,
			updatedAt: 113
		});
		await expect(getPublicFilament(guest(), 'FIL-1000')).resolves.toBeNull();
	});

	test('permite repetir una carga fallida después de corregir una referencia', async () => {
		await withTestFirestore(async (db) => {
			await setDoc(doc(db, 'filaments', 'FIL-001'), filamentFixture());
			await deleteDoc(doc(db, 'families', fixture.familyId));
		});
		const db = guest();
		const failed = getPublicCatalog(db);
		await expect(failed).rejects.toThrow('Faltan referencias del filamento FIL-001.');
		await withTestFirestore((db) =>
			setDoc(doc(db, 'families', fixture.familyId), {
				name: 'Familia ficticia',
				manufacturerId: 'demo-maker'
			})
		);
		const retry = getPublicCatalog(db);
		expect(retry).not.toBe(failed);
		await expect(retry).resolves.toMatchObject({ items: [{ code: 'FIL-001' }] });
	});
});

describe('reglas de acceso de clientes', () => {
	beforeEach(async () => {
		await seedPublicReferences();
		await withTestFirestore(async (db) => {
			await setDoc(doc(db, 'filaments', 'FIL-001'), filamentFixture());
			await Promise.all([
				setDoc(doc(db, 'private', 'settings'), { internal: true }),
				setDoc(doc(db, 'filaments', 'FIL-001', 'private', 'settings'), { internal: true })
			]);
		});
	});

	test('el invitado consulta las cinco colecciones y abre la ficha directamente', async () => {
		const db = guest();
		const collections = ['filaments', 'manufacturers', 'families', 'materials', 'finishes'];
		for (const path of collections) {
			expect((await getDocsFromServer(collection(db, path))).size).toBe(1);
		}

		await expect(getPublicFilament(db, 'FIL-001')).resolves.toMatchObject({
			code: 'FIL-001',
			manufacturer: 'Fabricante ficticio',
			family: 'Familia ficticia',
			material: 'PLA de prueba',
			finish: 'Mate de prueba'
		});
		await expect(getPublicFilament(db, 'FIL-002')).resolves.toBeNull();
		await expect(getPublicCatalog(db)).resolves.toMatchObject({ items: [{ code: 'FIL-001' }] });
	});

	test.each([
		['invitado', guest],
		['Google sin autorización', uninvited]
	] as const)('deniega escrituras y datos privados a %s', async (_role, connect) => {
		const db = connect();
		const item = doc(db, 'filaments', 'FIL-001');
		const attempts = [
			setDoc(doc(db, 'filaments', 'FIL-002'), fixture),
			updateDoc(item, { available: false, updatedAt: serverTimestamp() }),
			deleteDoc(item),
			setDoc(doc(db, 'manufacturers', 'demo-maker'), { name: 'Cambio' }),
			setDoc(doc(db, 'counters', 'filament'), { lastValue: 0 }),
			getDocFromServer(doc(db, 'counters', 'filament')),
			getDocFromServer(doc(db, 'private', 'settings')),
			getDocFromServer(doc(db, 'filaments', 'FIL-001', 'private', 'settings')),
			getDocsFromServer(collection(db, 'administrators'))
		];
		await Promise.all(attempts.map(assertFails));
		expect((await getDocFromServer(item)).get('available')).toBe(true);
	});

	test('solo Google verificado puede consultar su propio marcador y ningún cliente puede cambiarlo', async () => {
		const adminDb = admin();
		const uninvitedDb = uninvited();
		const listed = doc(adminDb, 'administrators', adminUid);
		const unlisted = doc(uninvitedDb, 'administrators', 'demo-uninvited');
		expect((await getDocFromServer(listed)).exists()).toBe(true);
		expect((await getDocFromServer(unlisted)).exists()).toBe(false);
		const otherProvider = environment.authenticatedContext(adminUid, {
			...google,
			firebase: { sign_in_provider: 'password' }
		});
		const unverified = environment.authenticatedContext(adminUid, {
			...google,
			email_verified: false
		});
		await Promise.all([
			assertFails(getDocFromServer(doc(guest(), 'administrators', adminUid))),
			assertFails(getDocFromServer(doc(uninvitedDb, 'administrators', adminUid))),
			assertFails(getDocFromServer(doc(otherProvider.firestore(), 'administrators', adminUid))),
			assertFails(getDocFromServer(doc(unverified.firestore(), 'administrators', adminUid))),
			assertFails(setDoc(unlisted, { enabled: true })),
			assertFails(updateDoc(listed, { enabled: false })),
			assertFails(deleteDoc(listed))
		]);
		expect((await getDocFromServer(listed)).data()).toEqual({ enabled: true });
	});
});

test('Auth reconoce a Google por su marcador y revalida después de revocarlo', async () => {
	const { app, auth, db } = connectEmulators();
	const changes = vi.fn<(access: FirebaseAccess, user?: User) => void>();
	const stop = observeFirebaseAccess(auth, db, changes);
	const google = GoogleAuthProvider.credential(
		JSON.stringify({
			sub: 'demo-google-access',
			name: 'Cuenta Google de prueba',
			email: 'demo-google-access@example.test',
			email_verified: true
		})
	);
	try {
		await vi.waitFor(() => expect(changes).toHaveBeenLastCalledWith('guest'));
		const account = await signInWithCredential(auth, google);
		expect(account.user.providerData[0].providerId).toBe('google.com');
		await vi.waitFor(() => expect(changes).toHaveBeenLastCalledWith('unauthorized'));
		expect(changes).toHaveBeenCalledWith('loading');
		const uid = account.user.uid;

		await withTestFirestore(async (fixtureDb) => {
			await setDoc(doc(fixtureDb, 'administrators', uid), { enabled: true });
		});
		await signOut(auth);
		await signInWithCredential(auth, google);
		await vi.waitFor(() =>
			expect(changes).toHaveBeenLastCalledWith(
				'administrator',
				expect.objectContaining({
					uid,
					displayName: 'Cuenta Google de prueba',
					email: 'demo-google-access@example.test'
				})
			)
		);

		await withTestFirestore(async (fixtureDb) => {
			await deleteDoc(doc(fixtureDb, 'administrators', uid));
		});
		await vi.waitFor(() => expect(changes).toHaveBeenLastCalledWith('unauthorized'));
	} finally {
		stop();
		try {
			if (auth.currentUser) await deleteUser(auth.currentUser);
		} finally {
			await deleteApp(app);
		}
	}
});

describe('administración con reglas activas', () => {
	test('crea, edita y elimina los cuatro catálogos, conservando sus IDs', async () => {
		const db = admin();
		const manufacturerId = await saveFirestoreCatalog(db, 'manufacturers', { name: '  Fábrica  ' });
		const secondManufacturer = await saveFirestoreCatalog(db, 'manufacturers', { name: 'Otra' });
		const cases = [
			['families', manufacturerId],
			['materials', undefined],
			['finishes', undefined]
		] as const;
		for (const [kind, maker] of cases) {
			const id = await saveFirestoreCatalog(db, kind, { name: 'Prueba', manufacturerId: maker });
			await expect(
				saveFirestoreCatalog(db, kind, { name: ' PRUEBA ', manufacturerId: maker })
			).rejects.toThrow('Ya existe');
			await expect(
				saveFirestoreCatalog(db, kind, {
					id,
					name: 'Nueva',
					manufacturerId: maker ? secondManufacturer : undefined
				})
			).resolves.toBe(id);
			expect((await getDocFromServer(doc(db, kind, id))).data()).toEqual(
				maker ? { name: 'Nueva', manufacturerId: secondManufacturer } : { name: 'Nueva' }
			);
			await deleteFirestoreCatalog(db, kind, id);
			expect((await getDocFromServer(doc(db, kind, id))).exists()).toBe(false);
		}
		await expect(saveFirestoreCatalog(db, 'manufacturers', { name: 'FÁBRICA' })).rejects.toThrow(
			'Ya existe'
		);
		await expect(saveFirestoreCatalog(db, 'manufacturers', { name: '🧵' })).rejects.toThrow(
			'no puede verificar'
		);
		await expect(
			saveFirestoreCatalog(db, 'manufacturers', { id: manufacturerId, name: 'FÁBRICA' })
		).resolves.toBe(manufacturerId);
		await expect(
			saveFirestoreCatalog(db, 'manufacturers', { id: manufacturerId, name: 'Marca “Ñ” – QA' })
		).resolves.toBe(manufacturerId);
		await deleteFirestoreCatalog(db, 'manufacturers', manufacturerId);
		await deleteFirestoreCatalog(db, 'manufacturers', secondManufacturer);
		expect((await getDocsFromServer(collection(db, 'manufacturers'))).empty).toBe(true);
	});

	test('reserva nombres concurrentemente y permite igual nombre de familia bajo distintos fabricantes', async () => {
		const db = admin();
		const results = await Promise.allSettled([
			saveFirestoreCatalog(db, 'manufacturers', { name: 'Fábrica' }),
			saveFirestoreCatalog(db, 'manufacturers', { name: 'FÁBRICA' })
		]);
		expect(results.filter((result) => result.status === 'fulfilled')).toHaveLength(1);
		const first = (await getDocsFromServer(collection(db, 'manufacturers'))).docs[0].id;
		const second = await saveFirestoreCatalog(db, 'manufacturers', { name: 'Otra' });
		const familyOne = await saveFirestoreCatalog(db, 'families', {
			name: 'Serie',
			manufacturerId: first
		});
		const familyTwo = await saveFirestoreCatalog(db, 'families', {
			name: 'serie',
			manufacturerId: second
		});
		await expect(
			saveFirestoreCatalog(db, 'families', { id: familyOne, name: 'Serie', manufacturerId: second })
		).rejects.toThrow('Ya existe');
		await expect(deleteFirestoreCatalog(db, 'manufacturers', first)).rejects.toThrow('en uso');
		await expect(deleteFirestoreCatalog(db, 'manufacturers', second)).rejects.toThrow('en uso');
		await deleteFirestoreCatalog(db, 'families', familyTwo);
		await expect(
			saveFirestoreCatalog(db, 'families', { name: 'Serie', manufacturerId: 'missing' })
		).rejects.toThrow();
	});

	test('crea FIL-001, asigna en concurrencia y nunca reutiliza ni desordena códigos', async () => {
		const db = admin();
		// Let all saves finish before the next test can clear Firestore, even if one fails.
		const settled = await Promise.allSettled([
			saveFirestoreFilament(db, inlineValues),
			saveFirestoreFilament(db, { ...inlineValues, colorName: 'Azul' }),
			saveFirestoreFilament(db, { ...inlineValues, colorName: 'Rojo' })
		]);
		const results = settled.map((result) => {
			if (result.status === 'rejected') throw result.reason;
			return result.value;
		});
		expect(results.map((result) => result.code).toSorted()).toEqual([
			'FIL-001',
			'FIL-002',
			'FIL-003'
		]);
		expect((await getDocsFromServer(collection(db, 'families'))).size).toBe(1);
		const { familyId, materialId, finishId } = (await getFirestoreFilament(db, 'FIL-001'))!;
		for (const [kind, id] of [
			['families', familyId],
			['materials', materialId],
			['finishes', finishId]
		] as const) {
			expect((await getDocFromServer(usage(db, kind, id))).get('count')).toBe(3);
		}
		await expect(getFirestoreFilament(db, 'FIL-001')).resolves.toMatchObject({
			hexColor: '#A5B9AC',
			available: true,
			externalId: null,
			notes: null,
			createdAt: expect.any(Timestamp),
			updatedAt: expect.any(Timestamp)
		});
		await deleteFirestoreFilament(db, 'FIL-001');
		await expect(getFirestoreFilament(db, 'FIL-001')).resolves.toBeNull();
		await expect(
			saveFirestoreFilament(db, { ...inlineValues, colorName: 'Naranja' })
		).resolves.toMatchObject({ code: 'FIL-004' });
		expect((await getDocFromServer(doc(db, 'counters', 'filament'))).data()).toEqual({
			lastValue: 4,
			code: 'FIL-004'
		});
	});

	test('continúa después de FIL-999 y revierte los conflictos sin escrituras parciales', async () => {
		const db = admin();
		const counter = doc(db, 'counters', 'filament');
		const boundary = { lastValue: 999, code: 'FIL-999' };
		await withTestFirestore((setup) => setDoc(doc(setup, counter.path), boundary));
		await expect(saveFirestoreFilament(db, inlineValues)).resolves.toMatchObject({
			code: 'FIL-1000'
		});
		await withTestFirestore((setup) => setDoc(doc(setup, counter.path), boundary));
		await expect(
			saveFirestoreFilament(db, { ...inlineValues, colorName: 'Otro', finishId: 'new:Nuevo' })
		).rejects.toThrow('El código FIL-1000 ya existe.');
		expect((await getDocFromServer(counter)).data()).toEqual(boundary);
		expect((await getDocsFromServer(collection(db, 'finishes'))).size).toBe(1);
	});

	test('reintenta el alta si otro cliente ocupa el código después de leer el contador', async () => {
		const firstTab = admin();
		const secondTab = admin();
		const firestore =
			await vi.importActual<typeof import('firebase/firestore')>('firebase/firestore');
		const queries = vi.mocked(getDocsFromServer);
		queries.mockImplementationOnce(async (...args) => {
			// The first tab has read the counter. Commit the second tab before it reads FIL-001.
			await expect(saveFirestoreFilament(secondTab, inlineValues)).resolves.toMatchObject({
				code: 'FIL-001'
			});
			return firestore.getDocsFromServer(...args);
		});
		try {
			await expect(
				saveFirestoreFilament(firstTab, { ...inlineValues, colorName: 'Azul' })
			).resolves.toMatchObject({ code: 'FIL-002' });
		} finally {
			queries.mockReset();
		}
	});

	test('edita todas las relaciones, conserva identidad y disponibilidad, y libera referencias antiguas', async () => {
		const db = admin();
		await saveFirestoreFilament(db, inlineValues);
		const original = (await getFirestoreFilament(db, 'FIL-001'))!;
		const initialFamily = await getDocFromServer(doc(db, 'families', original.familyId));
		await setFirestoreAvailability(db, original.code, false);
		const next = {
			...inlineValues,
			manufacturerId: 'new:Otra marca',
			familyId: 'new:Otra serie',
			materialId: 'new:PETG',
			finishId: 'new:Brillante',
			notes: '  Editado  '
		};
		await expect(saveFirestoreFilament(db, next, { code: original.code })).resolves.toMatchObject({
			code: original.code
		});
		await expect(getFirestoreFilament(db, original.code)).resolves.toMatchObject({
			id: original.id,
			createdAt: original.createdAt,
			available: false,
			notes: 'Editado',
			familyId: expect.not.stringMatching(original.familyId)
		});
		await deleteFirestoreCatalog(db, 'families', original.familyId);
		await deleteFirestoreCatalog(db, 'manufacturers', initialFamily.get('manufacturerId'));
		await deleteFirestoreCatalog(db, 'materials', original.materialId);
		await deleteFirestoreCatalog(db, 'finishes', original.finishId);
		const current = (await getFirestoreFilament(db, original.code))!;
		for (const [kind, id] of [
			['families', current.familyId],
			['materials', current.materialId],
			['finishes', current.finishId]
		] as const) {
			await expect(deleteFirestoreCatalog(db, kind, id)).rejects.toThrow('en uso');
		}
	});

	test('valida referencias y advierte duplicados normalizados antes de confirmar catálogos y código', async () => {
		const db = admin();
		await expect(
			saveFirestoreFilament(db, { ...inlineValues, materialId: 'missing' })
		).rejects.toThrow();
		expect((await getDocsFromServer(collection(db, 'manufacturers'))).empty).toBe(true);
		expect((await getDocFromServer(doc(db, 'counters', 'filament'))).exists()).toBe(false);
		const duplicate = { ...inlineValues, colorName: ' Ámbar ', externalId: ' aBc ' };
		await saveFirestoreFilament(db, duplicate);
		const item = (await getFirestoreFilament(db, 'FIL-001'))!;
		await expect(
			saveFirestoreFilament(db, {
				...inlineValues,
				manufacturerId: 'new:Otro fabricante',
				familyId: item.familyId
			})
		).rejects.toThrow();
		const second = { ...duplicate, colorName: 'ÁMBAR', externalId: 'ABC', finishId: 'new:Brillo' };
		const warning = await saveFirestoreFilament(db, second);
		expect(warning.duplicate).toEqual(['FIL-001']);
		expect((await getDocsFromServer(collection(db, 'finishes'))).size).toBe(1);
		await expect(
			saveFirestoreFilament(db, second, { confirmDuplicate: warning.confirmation })
		).resolves.toMatchObject({ code: 'FIL-002' });
		await expect(
			saveFirestoreFilament(db, { ...duplicate, colorName: 'Azul' }, { code: 'FIL-001' })
		).resolves.toMatchObject({ code: 'FIL-001' });
		await expect(saveFirestoreFilament(db, duplicate, { code: 'FIL-001' })).resolves.toMatchObject({
			duplicate: ['FIL-002']
		});
	});

	test('solo una de dos ediciones simultáneas guarda un posible duplicado sin confirmar', async () => {
		const firstTab = admin();
		const secondTab = admin();
		await saveFirestoreFilament(firstTab, inlineValues);
		await saveFirestoreFilament(secondTab, { ...inlineValues, colorName: 'Azul original' });
		const values = { ...inlineValues, colorName: 'Ámbar', externalId: 'ABC' };
		const alternate = { ...values, colorName: 'ÁMBAR', externalId: 'abc' };
		const firestore =
			await vi.importActual<typeof import('firebase/firestore')>('firebase/firestore');
		const bothQueriesRead = Promise.withResolvers<void>();
		const queries = vi.mocked(getDocsFromServer);
		let reads = 0;
		// Hold both server snapshots until each tab has checked the family before either can commit.
		queries.mockImplementation(async (...args) => {
			const snapshot = await firestore.getDocsFromServer(...args);
			if (++reads === 2) bothQueriesRead.resolve();
			await bothQueriesRead.promise;
			return snapshot;
		});
		const edits = Promise.all([
			saveFirestoreFilament(firstTab, values, { code: 'FIL-001' }),
			saveFirestoreFilament(secondTab, alternate, { code: 'FIL-002' })
		]);
		const results = await edits.finally(() => queries.mockReset());
		const [saved] = results.filter((result) => result.code);
		const warningIndex = results.findIndex((result) => result.duplicate);
		expect(warningIndex).not.toBe(-1);
		const warning = results[warningIndex];
		expect(warning.duplicate).toEqual([saved.code]);
		const [db, pending, code] =
			warningIndex === 0
				? ([firstTab, values, 'FIL-001'] as const)
				: ([secondTab, alternate, 'FIL-002'] as const);
		const previous = await getFirestoreFilament(db, code);
		expect(previous?.externalId).toBeNull();
		await expect(
			saveFirestoreFilament(db, pending, {
				code,
				confirmDuplicate: warning.confirmation
			})
		).resolves.toMatchObject({ code });
		await expect(getFirestoreFilament(db, code)).resolves.toMatchObject({
			id: previous?.id,
			createdAt: previous?.createdAt,
			colorName: pending.colorName,
			externalId: pending.externalId
		});
	});

	test('pide otra confirmación si otra pestaña añade un duplicado a los códigos revisados', async () => {
		const firstTab = admin();
		const secondTab = admin();
		await saveFirestoreFilament(firstTab, inlineValues);
		await saveFirestoreFilament(firstTab, { ...inlineValues, colorName: 'Azul original' });
		const options = { code: 'FIL-002' };
		const warning = await saveFirestoreFilament(firstTab, inlineValues, options);
		expect(warning.duplicate).toEqual(['FIL-001']);
		const otherWarning = await saveFirestoreFilament(secondTab, inlineValues);
		await expect(
			saveFirestoreFilament(secondTab, inlineValues, {
				confirmDuplicate: otherWarning.confirmation
			})
		).resolves.toMatchObject({ code: 'FIL-003' });
		const nextWarning = await saveFirestoreFilament(firstTab, inlineValues, {
			...options,
			confirmDuplicate: warning.confirmation
		});
		expect(nextWarning.duplicate).toEqual(['FIL-001', 'FIL-003']);
		await expect(getFirestoreFilament(firstTab, 'FIL-002')).resolves.toMatchObject({
			colorName: 'Azul original'
		});
		await expect(
			saveFirestoreFilament(firstTab, inlineValues, {
				...options,
				confirmDuplicate: nextWarning.confirmation
			})
		).resolves.toMatchObject(options);
	});

	test('la carga pública refleja altas, renombres, edición, disponibilidad y bajas en la misma sesión', async () => {
		const db = admin();
		const empty = getPublicCatalog(db);
		await expect(empty).resolves.toMatchObject({ items: [] });
		await saveFirestoreFilament(db, inlineValues);
		const request = getPublicCatalog(db);
		expect(request).not.toBe(empty);
		await expect(request).resolves.toMatchObject({ items: [{ code: 'FIL-001', available: true }] });
		const maker = (await request).options.manufacturers[0].id;
		await saveFirestoreCatalog(db, 'manufacturers', { id: maker, name: 'Marca renombrada' });
		await expect(getPublicFilament(db, 'FIL-001')).resolves.toMatchObject({
			manufacturer: 'Marca renombrada'
		});
		await saveFirestoreFilament(
			db,
			{ ...inlineValues, manufacturerId: maker, colorName: 'Otro verde' },
			{ code: 'FIL-001' }
		);
		await setFirestoreAvailability(db, 'FIL-001', false);
		await expect(getPublicCatalog(db)).resolves.toMatchObject({
			items: [{ colorName: 'Otro verde', available: false }]
		});
		await deleteFirestoreFilament(db, 'FIL-001');
		await expect(getPublicFilament(db, 'FIL-001')).resolves.toBeNull();
		await expect(getPublicCatalog(db)).resolves.toMatchObject({ items: [] });
	});

	test('rechaza cambios directos al contador, código, campos y referencias sin el commit legítimo', async () => {
		const db = admin();
		const counter = doc(db, 'counters', 'filament');
		await assertFails(setDoc(counter, { lastValue: 1, code: 'FIL-001' }));
		await saveFirestoreFilament(db, inlineValues);
		const original = doc(db, 'filaments', 'FIL-001');
		const data = (await getDocFromServer(original)).data()!;
		const next = {
			...data,
			id: crypto.randomUUID(),
			createdAt: serverTimestamp(),
			updatedAt: serverTimestamp()
		};
		const invalidAllocations = [
			['FIL-003', 3],
			['FIL-0002', 2],
			['FIL-002', 1],
			['FIL-002', 2]
		] as const;
		for (const [code, lastValue] of invalidAllocations) {
			const batch = writeBatch(db);
			batch.set(counter, { lastValue, code });
			batch.set(doc(db, 'filaments', code), next);
			await assertFails(batch.commit());
		}
		await assertFails(updateDoc(counter, { lastValue: 0 }));
		await assertFails(deleteDoc(counter));
		await assertFails(setDoc(doc(db, 'filaments', 'FIL-002'), next));
		await assertFails(
			updateDoc(original, { id: crypto.randomUUID(), updatedAt: serverTimestamp() })
		);
		await assertFails(
			updateDoc(original, { createdAt: serverTimestamp(), updatedAt: serverTimestamp() })
		);
		await assertFails(updateDoc(original, { code: 'FIL-002', updatedAt: serverTimestamp() }));
		await assertFails(updateDoc(original, { hexColor: '#abcdef', updatedAt: serverTimestamp() }));
		await assertFails(
			updateDoc(original, { colorName: '🧵'.repeat(101), updatedAt: serverTimestamp() })
		);
		await assertFails(updateDoc(original, { colorName: '\u00a0', updatedAt: serverTimestamp() }));
		await assertFails(updateDoc(original, { materialId: 'missing', updatedAt: serverTimestamp() }));
		await assertFails(deleteDoc(original));
		expect((await getDocFromServer(counter)).get('lastValue')).toBe(1);
	});

	test('protege la revisión y exige que avance con el cambio de familia, color o ID externo', async () => {
		const db = admin();
		const path = 'filamentDuplicateState/revision';
		const revision = doc(db, path);
		await saveFirestoreFilament(db, inlineValues);
		await assertFails(getDocFromServer(doc(guest(), path)));
		await assertFails(getDocFromServer(doc(uninvited(), path)));
		await assertFails(setDoc(doc(uninvited(), path), { version: 2, code: 'FIL-001' }));
		await assertFails(setDoc(revision, { version: 2, code: 'FIL-001' }));
		await assertFails(deleteDoc(revision));
		const filament = doc(db, 'filaments', 'FIL-001');
		await assertFails(updateDoc(filament, { colorName: 'Otro', updatedAt: serverTimestamp() }));
		const batch = writeBatch(db);
		batch.set(revision, { version: 3, code: 'FIL-001' });
		batch.update(filament, { externalId: 'ABC', updatedAt: serverTimestamp() });
		await assertFails(batch.commit());
		await setFirestoreAvailability(db, 'FIL-001', false);
		await saveFirestoreFilament(db, { ...inlineValues, notes: 'Nota' }, { code: 'FIL-001' });
		expect((await getDocFromServer(revision)).get('version')).toBe(1);
		await saveFirestoreFilament(db, { ...inlineValues, externalId: 'ABC' }, { code: 'FIL-001' });
		expect((await getDocFromServer(revision)).get('version')).toBe(2);
	});

	test('detecta duplicados de un catálogo existente antes de crear la revisión', async () => {
		const db = admin();
		const revision = doc(db, 'filamentDuplicateState', 'revision');
		await saveFirestoreFilament(db, inlineValues);
		await withTestFirestore((setup) => deleteDoc(doc(setup, revision.path)));
		const warning = await saveFirestoreFilament(db, inlineValues);
		expect(warning.duplicate).toEqual(['FIL-001']);
		expect((await getDocFromServer(revision)).exists()).toBe(false);
		await expect(
			saveFirestoreFilament(db, inlineValues, { confirmDuplicate: warning.confirmation })
		).resolves.toMatchObject({ code: 'FIL-002' });
		expect((await getDocFromServer(revision)).data()).toEqual({ version: 1, code: 'FIL-002' });
	});

	test('bloquea borrar referencias en uso, falsificar usos y eludir nombres canónicos', async () => {
		const db = admin();
		await saveFirestoreFilament(db, inlineValues);
		const { items, options } = await getPublicCatalog(db);
		const item = items[0];
		for (const [kind, id] of [
			['manufacturers', item.manufacturerId],
			['families', item.familyId],
			['materials', item.materialId],
			['finishes', item.finishId]
		] as const) {
			await assertFails(deleteDoc(doc(db, kind, id)));
			await assertFails(deleteDoc(usage(db, kind, id)));
			await assertFails(setDoc(usage(db, kind, id), { count: 0, childId: 'FIL-001', delta: -1 }));
		}
		await assertFails(setDoc(doc(db, 'manufacturers', 'evil'), { name: ' Otro ' }));
		const material = doc(db, 'materials', item.materialId);
		await assertFails(updateDoc(material, { name: 'Otro', private: true }));
		await assertFails(updateDoc(material, { name: 'Otro' }));
		const owner = doc(
			db,
			'catalogNames',
			'manufacturers',
			'scopes',
			'-',
			'entries',
			'n' + Buffer.from('fabricante ficticio').toString('hex').toUpperCase()
		);
		await assertFails(updateDoc(owner, { id: 'evil' }));
		await assertFails(deleteDoc(owner));
		const decomposed = 'Fábrica';
		const attempt = writeBatch(db);
		attempt.set(doc(db, 'manufacturers', 'evil'), { name: decomposed });
		attempt.set(usage(db, 'manufacturers', 'evil'), { count: 0, childId: null, delta: 0 });
		attempt.set(
			doc(
				db,
				'catalogNames',
				'manufacturers',
				'scopes',
				'-',
				'entries',
				'n' + Buffer.from(decomposed.toLowerCase()).toString('hex').toUpperCase()
			),
			{ id: 'evil' }
		);
		await assertFails(attempt.commit());
		expect(options.manufacturers).toHaveLength(1);
	});

	test('no permite repetir el último ajuste de uso ni borrar mediante un lote parcial', async () => {
		const db = admin();
		await saveFirestoreFilament(db, inlineValues);
		const item = (await getFirestoreFilament(db, 'FIL-001'))!;
		const material = item.materialId;
		const alternate = await saveFirestoreCatalog(db, 'materials', { name: 'PETG' });
		await saveFirestoreFilament(
			db,
			{ ...inlineValues, materialId: alternate },
			{ code: item.code }
		);
		const source = usage(db, 'materials', material);
		const target = usage(db, 'materials', alternate);
		expect((await getDocFromServer(source)).data()).toEqual({
			count: 0,
			childId: item.code,
			delta: -1
		});
		expect((await getDocFromServer(target)).data()).toEqual({
			count: 1,
			childId: item.code,
			delta: 1
		});

		const replay = writeBatch(db);
		replay.update(doc(db, 'filaments', item.code), {
			materialId: material,
			updatedAt: serverTimestamp()
		});
		replay.set(source, { count: 1, childId: item.code, delta: 1 });
		await assertFails(replay.commit());
		expect((await getDocFromServer(source)).get('count')).toBe(0);
		expect((await getFirestoreFilament(db, item.code))?.materialId).toBe(alternate);

		const removeInUse = writeBatch(db);
		removeInUse.delete(doc(db, 'materials', alternate));
		removeInUse.delete(target);
		removeInUse.delete(doc(db, 'catalogNames', 'materials', 'scopes', '-', 'entries', 'n70657467'));
		removeInUse.update(doc(db, 'filaments', item.code), {
			notes: 'No debe persistir',
			updatedAt: serverTimestamp()
		});
		await assertFails(removeInUse.commit());
		expect((await getFirestoreFilament(db, item.code))?.notes).toBeNull();
	});

	test('persiste, actualiza, limpia y valida en reglas los parámetros térmicos y documentos legados', async () => {
		const db = admin();
		const created = await saveFirestoreFilament(db, {
			...inlineValues,
			printTempMinC: '190',
			printTempMaxC: '230',
			dryingTempC: '55',
			dryingHours: '8'
		});
		expect(created.code).toBe('FIL-001');
		await expect(getPublicFilament(guest(), 'FIL-001')).resolves.toMatchObject({
			printTempMinC: 190,
			printTempMaxC: 230,
			dryingTempC: 55,
			dryingHours: 8
		});

		const stored = await getFirestoreFilament(db, 'FIL-001');
		expect(stored).not.toBeNull();
		await saveFirestoreFilament(
			db,
			{
				manufacturerId: (await getPublicCatalog(db)).options.manufacturers[0].id,
				familyId: stored!.familyId,
				materialId: stored!.materialId,
				finishId: stored!.finishId,
				colorName: stored!.colorName,
				hexColor: stored!.hexColor,
				externalId: stored!.externalId ?? '',
				printTempMinC: '',
				printTempMaxC: '',
				dryingTempC: '65',
				dryingHours: '6',
				notes: ''
			},
			{ code: 'FIL-001' }
		);
		await expect(getPublicFilament(guest(), 'FIL-001')).resolves.toMatchObject({
			printTempMinC: null,
			printTempMaxC: null,
			dryingTempC: 65,
			dryingHours: 6
		});

		const ref = doc(db, 'filaments', 'FIL-001');
		for (const invalid of [
			{ printTempMinC: 190, printTempMaxC: null },
			{ printTempMinC: 240, printTempMaxC: 220 },
			{ printTempMinC: 99, printTempMaxC: 220 },
			{ dryingTempC: 55, dryingHours: null },
			{ dryingTempC: 55, dryingHours: 0 },
			{ dryingTempC: 205, dryingHours: 8 },
			{ printTempMinC: 190.5, printTempMaxC: 230 }
		]) {
			await assertFails(updateDoc(ref, { ...invalid, updatedAt: serverTimestamp() }));
		}

		// Legacy filament without thermal fields still allows reading and toggling availability.
		await withTestFirestore((setup) =>
			setDoc(doc(setup, 'filaments', 'FIL-002'), {
				id: crypto.randomUUID(),
				familyId: stored!.familyId,
				materialId: stored!.materialId,
				finishId: stored!.finishId,
				colorName: 'Legado sin térmicos',
				hexColor: '#334455',
				externalId: null,
				notes: null,
				available: true,
				createdAt: Timestamp.now(),
				updatedAt: Timestamp.now()
			})
		);
		await expect(getPublicFilament(guest(), 'FIL-002')).resolves.toMatchObject({
			printTempMinC: null,
			printTempMaxC: null,
			dryingTempC: null,
			dryingHours: null,
			available: true
		});
		await setFirestoreAvailability(db, 'FIL-002', false);
		await expect(getPublicFilament(guest(), 'FIL-002')).resolves.toMatchObject({
			available: false
		});
	});

	test('revoca escrituras en la sesión activa y bloquea las operaciones REST anónimas y no autorizadas', async () => {
		const db = admin();
		const { app, auth } = connectEmulators();
		const credential = GoogleAuthProvider.credential(
			JSON.stringify({
				sub: 'demo-rest-uninvited',
				email: 'demo-rest-uninvited@example.test',
				email_verified: true
			})
		);
		try {
			const { user } = await signInWithCredential(auth, credential);
			const token = await user.getIdToken();
			const root = `http://${firestoreEmulator.host}:${firestoreEmulator.port}/v1/projects/${demoProjectId}/databases/(default)/documents`;
			const rootPath = `projects/${demoProjectId}/databases/(default)/documents`;
			function createValidMaterial(bearer?: string) {
				const prefix = `${rootPath}/`;
				const id = 'rest-attempt';
				const writes = [
					{ name: prefix + 'materials/' + id, fields: { name: { stringValue: 'Prueba REST' } } },
					{
						name: prefix + 'catalogUsage/materials/entries/' + id,
						fields: {
							count: { integerValue: '0' },
							childId: { nullValue: null },
							delta: { integerValue: '0' }
						}
					},
					{
						name:
							prefix +
							'catalogNames/materials/scopes/-/entries/n' +
							Buffer.from('prueba rest').toString('hex').toUpperCase(),
						fields: { id: { stringValue: id } }
					}
				].map((update) => ({ update, currentDocument: { exists: false } }));
				return fetch(`${root}:commit`, {
					method: 'POST',
					headers: {
						'Content-Type': 'application/json',
						...(bearer ? { Authorization: `Bearer ${bearer}` } : {})
					},
					body: JSON.stringify({ writes })
				});
			}
			for (const bearer of [undefined, token])
				expect((await createValidMaterial(bearer)).status).toBe(403);
			await withTestFirestore((setup) =>
				setDoc(doc(setup, 'administrators', user.uid), { enabled: true })
			);
			expect((await createValidMaterial(token)).status).toBe(200);
			await saveFirestoreFilament(db, inlineValues);
			await withTestFirestore((setup) =>
				setDoc(doc(setup, 'administrators', adminUid), { enabled: false })
			);
			await assertFails(setFirestoreAvailability(db, 'FIL-001', false));
			await assertFails(saveFirestoreCatalog(db, 'finishes', { name: 'Otro' }));
			await expect(getPublicFilament(db, 'FIL-001')).resolves.toMatchObject({ available: true });
		} finally {
			if (auth.currentUser) await deleteUser(auth.currentUser);
			await deleteApp(app);
		}
	});
});
