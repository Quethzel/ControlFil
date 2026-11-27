import { afterAll, beforeAll, beforeEach, expect, test } from 'vitest';
import { initializeTestEnvironment, type RulesTestEnvironment } from '@firebase/rules-unit-testing';
import { deleteApp } from 'firebase/app';
import { deleteUser, signInAnonymously } from 'firebase/auth';
import {
	deleteDoc,
	doc,
	getDocFromServer,
	setDoc,
	Timestamp,
	type Firestore
} from 'firebase/firestore';
import { createFirestoreFilament, getFirestoreFilament } from './catalog.js';
import { connectEmulators, demoProjectId, firestoreEmulator } from './emulators.js';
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

test('conecta Auth y bloquea lecturas y escrituras de clientes con y sin sesión', async () => {
	const { app, auth, db } = connectEmulators();
	const manufacturer = doc(db, 'manufacturers', 'demo-maker');
	try {
		await expect(getDocFromServer(manufacturer)).rejects.toMatchObject({
			code: 'permission-denied'
		});
		await expect(setDoc(manufacturer, { name: 'Cambio anónimo' })).rejects.toMatchObject({
			code: 'permission-denied'
		});

		// Identidad efímera para comprobar Auth; la aplicación no expone esta opción.
		const { user } = await signInAnonymously(auth);
		expect(user.isAnonymous).toBe(true);
		expect(user.uid).toBeTruthy();
		await expect(getDocFromServer(manufacturer)).rejects.toMatchObject({
			code: 'permission-denied'
		});
		await expect(setDoc(manufacturer, { name: 'Cambio autenticado' })).rejects.toMatchObject({
			code: 'permission-denied'
		});
	} finally {
		try {
			if (auth.currentUser) await deleteUser(auth.currentUser);
		} finally {
			await deleteApp(app);
		}
	}
});
