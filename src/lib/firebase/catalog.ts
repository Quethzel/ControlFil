import {
	doc,
	getDocFromServer,
	runTransaction,
	serverTimestamp,
	type Firestore
} from 'firebase/firestore';
import {
	familyDocument,
	filamentCode,
	filamentCounter,
	firestoreFilamentDocument,
	firestoreFilamentInput,
	type CounterDocument,
	type NewFirestoreFilament
} from './model.js';

export async function getFirestoreFilament(db: Firestore, code: string) {
	if (!filamentCode.safeParse(code).success) return null;
	const snapshot = await getDocFromServer(doc(db, 'filaments', code));
	return snapshot.exists() ? { ...firestoreFilamentDocument.parse(snapshot.data()), code } : null;
}

export function createFirestoreFilament(db: Firestore, input: NewFirestoreFilament) {
	const data = firestoreFilamentInput.parse(input);
	const id = globalThis.crypto.randomUUID();
	const counterRef = doc(db, 'counters', 'filament');
	const familyRef = doc(db, 'families', data.familyId);
	const materialRef = doc(db, 'materials', data.materialId);
	const finishRef = doc(db, 'finishes', data.finishId);

	return runTransaction(db, async (transaction) => {
		const [counter, family, material, finish] = await Promise.all([
			transaction.get(counterRef),
			transaction.get(familyRef),
			transaction.get(materialRef),
			transaction.get(finishRef)
		]);
		if (!family.exists() || !material.exists() || !finish.exists()) {
			throw new Error('La familia, el material y el acabado deben existir.');
		}
		const { manufacturerId } = familyDocument.parse(family.data());
		const manufacturer = await transaction.get(doc(db, 'manufacturers', manufacturerId));
		if (!manufacturer.exists()) throw new Error('El fabricante de la familia debe existir.');

		const lastValue = counter.exists() ? filamentCounter.parse(counter.data()).lastValue : 0;
		const nextValue = lastValue + 1;
		if (!Number.isSafeInteger(nextValue)) throw new Error('Se agotó la numeración FIL.');
		const code = `FIL-${String(nextValue).padStart(3, '0')}`;
		const filamentRef = doc(db, 'filaments', code);
		if ((await transaction.get(filamentRef)).exists()) {
			throw new Error(`El código ${code} ya existe. Revisa el contador FIL.`);
		}

		const timestamp = serverTimestamp();
		transaction.set(filamentRef, {
			...data,
			id,
			externalId: data.externalId || null,
			notes: data.notes || null,
			createdAt: timestamp,
			updatedAt: timestamp
		});
		transaction.set(counterRef, { lastValue: nextValue } satisfies CounterDocument);
		return code;
	});
}
