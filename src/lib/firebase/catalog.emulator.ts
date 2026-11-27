import { afterAll, beforeAll, beforeEach, describe, expect, test, vi } from 'vitest';
import {
	assertFails,
	initializeTestEnvironment,
	type RulesTestEnvironment
} from '@firebase/rules-unit-testing';
import { deleteApp } from 'firebase/app';
import { deleteUser, GoogleAuthProvider, signInWithCredential, signOut } from 'firebase/auth';
import {
	collection,
	deleteDoc,
	doc,
	getDocFromServer,
	getDocsFromServer,
	setDoc,
	Timestamp,
	updateDoc,
	type Firestore
} from 'firebase/firestore';
import { observeFirebaseAccess, type FirebaseAccess } from './access.js';
import { createFirestoreFilament, getFirestoreFilament } from './catalog.js';
import { connectEmulators, demoProjectId, firestoreEmulator } from './emulators.js';
import { getPublicCatalog, getPublicFilament, searchPublicCatalog } from './public-catalog.js';
import type {
	CounterDocument,
	FamilyDocument,
	FinishDocument,
	ManufacturerDocument,
	MaterialDocument,
	NewFirestoreFilament
} from './model.js';

const fixture = {
	familyId: 'demo-family',
	materialId: 'demo-pla',
	finishId: 'demo-matte',
	colorName: 'Verde de prueba',
	hexColor: '#a5b9ac'
} satisfies NewFirestoreFilament;

let environment: RulesTestEnvironment;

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
});

afterAll(async () => {
	await environment?.cleanup();
});

test('asigna códigos en paralelo, lee el resultado y no reutiliza un código borrado', async () => {
	await withTestFirestore(async (db) => {
		const codes = await Promise.all([
			createFirestoreFilament(db, fixture),
			createFirestoreFilament(db, { ...fixture, colorName: 'Azul de prueba' })
		]);
		expect(codes.toSorted()).toEqual(['FIL-001', 'FIL-002']);
		const filament = await getFirestoreFilament(db, codes[0]);
		expect(filament).toMatchObject({
			...fixture,
			code: codes[0],
			hexColor: '#A5B9AC',
			available: true,
			externalId: null,
			notes: null,
			createdAt: expect.any(Timestamp),
			updatedAt: expect.any(Timestamp)
		});

		await deleteDoc(doc(db, 'filaments', codes[0]));
		await expect(getFirestoreFilament(db, codes[0])).resolves.toBeNull();
		await expect(createFirestoreFilament(db, fixture)).resolves.toBe('FIL-003');
	});
});

test('rechaza referencias inexistentes sin consumir numeración', async () => {
	await withTestFirestore(async (db) => {
		await expect(
			createFirestoreFilament(db, { ...fixture, materialId: 'missing' })
		).rejects.toThrow('La familia, el material y el acabado deben existir.');
		await deleteDoc(doc(db, 'manufacturers', 'demo-maker'));
		await expect(createFirestoreFilament(db, fixture)).rejects.toThrow(
			'El fabricante de la familia debe existir.'
		);
		expect((await getDocFromServer(doc(db, 'counters', 'filament'))).exists()).toBe(false);
		await expect(getFirestoreFilament(db, 'FIL-001')).resolves.toBeNull();
	});
});

test('continúa después de FIL-999 y conserva datos si el contador apunta a un código ocupado', async () => {
	await withTestFirestore(async (db) => {
		const counter = doc(db, 'counters', 'filament');
		await setDoc(counter, { lastValue: 999 } satisfies CounterDocument);
		await expect(createFirestoreFilament(db, fixture)).resolves.toBe('FIL-1000');
		await setDoc(counter, { lastValue: 999 } satisfies CounterDocument);
		await expect(
			createFirestoreFilament(db, { ...fixture, colorName: 'Otro color' })
		).rejects.toThrow('El código FIL-1000 ya existe.');
		await expect(getFirestoreFilament(db, 'FIL-1000')).resolves.toMatchObject({
			colorName: fixture.colorName
		});
		expect((await getDocFromServer(counter)).data()).toEqual({ lastValue: 999 });
	});
});

describe('catálogo público de Firestore', () => {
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
			await createFirestoreFilament(db, fixture);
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
	const adminUid = 'demo-admin';
	const google = { email_verified: true, firebase: { sign_in_provider: 'google.com' } } as const;

	beforeEach(async () => {
		await withTestFirestore(async (db) => {
			await createFirestoreFilament(db, fixture);
			await Promise.all([
				setDoc(doc(db, 'administrators', adminUid), { enabled: true }),
				setDoc(doc(db, 'private', 'settings'), { internal: true }),
				setDoc(doc(db, 'filaments', 'FIL-001', 'private', 'settings'), { internal: true })
			]);
		});
	});

	function admin() {
		return environment.authenticatedContext(adminUid, google).firestore() as unknown as Firestore;
	}
	function uninvited() {
		return environment
			.authenticatedContext('demo-uninvited', google)
			.firestore() as unknown as Firestore;
	}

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
		['Google sin autorización', uninvited],
		['administrador autorizado', admin]
	] as const)('deniega escrituras y datos privados a %s', async (_role, connect) => {
		const db = connect();
		const item = doc(db, 'filaments', 'FIL-001');
		const attempts = [
			setDoc(doc(db, 'filaments', 'FIL-002'), fixture),
			updateDoc(item, { available: false }),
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
	const changes = vi.fn<(access: FirebaseAccess) => void>();
	const stop = observeFirebaseAccess(auth, db, changes);
	const google = GoogleAuthProvider.credential(
		JSON.stringify({
			sub: 'demo-google-access',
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
		await vi.waitFor(() => expect(changes).toHaveBeenLastCalledWith('administrator'));

		await withTestFirestore(async (fixtureDb) => {
			await deleteDoc(doc(fixtureDb, 'administrators', uid));
		});
		await signOut(auth);
		await signInWithCredential(auth, google);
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
