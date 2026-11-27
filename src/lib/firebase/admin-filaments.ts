import {
	collection,
	doc,
	getDocsFromServer,
	query,
	serverTimestamp,
	where,
	type Firestore
} from 'firebase/firestore';
import { z } from 'zod';
import type { FilamentFormValues } from '../catalog/admin.js';
import { casefold } from '../catalog/search.js';
import { AdminInputError, catalogChanges } from './admin-catalogs.js';
import { filamentCode, filamentCounter, firestoreFilamentInput } from './model.js';
import { invalidatePublicCatalog } from './public-catalog.js';
import { runAdminTransaction } from './admin-transaction.js';

const formFields = firestoreFilamentInput.omit({
	familyId: true,
	materialId: true,
	finishId: true,
	available: true
});
const selections = [
	['manufacturers', 'manufacturerId'],
	['families', 'familyId'],
	['materials', 'materialId'],
	['finishes', 'finishId']
] as const;

export async function saveFirestoreFilament(
	db: Firestore,
	values: FilamentFormValues,
	options: { code?: string; confirmDuplicate?: boolean } = {}
) {
	const fields = formFields.parse(values);
	const code = options.code === undefined ? undefined : filamentCode.parse(options.code);
	const counterRef = doc(db, 'counters', 'filament');
	const uuid = globalThis.crypto.randomUUID();
	const result = await runAdminTransaction(db, async (tx) => {
		const itemRef = code ? doc(db, 'filaments', code) : undefined;
		const snapshot = await tx.get(itemRef ?? counterRef);
		if (code && !snapshot.exists()) throw new AdminInputError('El filamento ya no existe.');
		const current = code ? snapshot.data() : undefined;
		const changes = catalogChanges(db, tx);
		const ids = {} as Record<(typeof selections)[number][1], string>;
		for (const [kind, field] of selections) {
			try {
				ids[field] = await changes.select(
					kind,
					values[field],
					kind === 'families' ? ids.manufacturerId : undefined
				);
			} catch (error) {
				if (!(error instanceof z.ZodError || error instanceof AdminInputError)) throw error;
				throw new z.ZodError([
					{
						code: 'custom',
						path: [field],
						message:
							error instanceof z.ZodError
								? values[field].startsWith('new:')
									? error.issues[0].message
									: 'Selecciona un valor.'
								: error.message
					}
				]);
			}
		}
		const { familyId, materialId, finishId } = ids;
		if (!options.confirmDuplicate) {
			const siblings = await getDocsFromServer(
				query(collection(db, 'filaments'), where('familyId', '==', familyId))
			);
			const color = casefold(fields.colorName);
			const externalId = casefold(fields.externalId ?? '');
			const duplicate = siblings.docs
				.filter(
					(item) =>
						item.id !== code &&
						casefold(item.get('colorName')) === color &&
						casefold(item.get('externalId') ?? '') === externalId
				)
				.map((item) => item.id);
			if (duplicate.length) return { duplicate } as const;
		}

		const nextValue = code
			? 0
			: (snapshot.exists() ? filamentCounter.parse(snapshot.data()).lastValue : 0) + 1;
		if (!Number.isSafeInteger(nextValue)) throw new AdminInputError('Se agotó la numeración FIL.');
		const allocated = code ?? `FIL-${String(nextValue).padStart(3, '0')}`;
		const target = itemRef ?? doc(db, 'filaments', allocated);
		if (!code && (await tx.get(target)).exists()) {
			throw new AdminInputError(`El código ${allocated} ya existe. Revisa el contador FIL.`);
		}
		changes.change('families', allocated, current?.familyId, familyId);
		changes.change('materials', allocated, current?.materialId, materialId);
		changes.change('finishes', allocated, current?.finishId, finishId);
		const catalogs = await changes.write();
		const timestamp = serverTimestamp();
		const data = {
			...fields,
			familyId,
			materialId,
			finishId,
			externalId: fields.externalId || null,
			notes: fields.notes || null,
			updatedAt: timestamp
		};
		if (code) tx.update(target, data);
		else {
			tx.set(target, { ...data, id: uuid, available: true, createdAt: timestamp });
			tx.set(counterRef, { lastValue: nextValue, code: allocated });
		}
		return { code: allocated, catalogs } as const;
	});
	if (result.code) invalidatePublicCatalog(db, 'filaments', ...result.catalogs);
	return result;
}

export async function setFirestoreAvailability(db: Firestore, code: string, available: boolean) {
	const ref = doc(db, 'filaments', filamentCode.parse(code));
	await runAdminTransaction(db, async (tx) => {
		if (!(await tx.get(ref)).exists()) throw new AdminInputError('El filamento ya no existe.');
		tx.update(ref, { available: z.boolean().parse(available), updatedAt: serverTimestamp() });
	});
	invalidatePublicCatalog(db, 'filaments');
}

export async function deleteFirestoreFilament(db: Firestore, code: string) {
	const ref = doc(db, 'filaments', filamentCode.parse(code));
	await runAdminTransaction(db, async (tx) => {
		const snapshot = await tx.get(ref);
		if (!snapshot.exists()) throw new AdminInputError('El filamento ya no existe.');
		const changes = catalogChanges(db, tx);
		for (const [kind, field] of selections.slice(1)) {
			changes.change(kind, code, snapshot.get(field));
		}
		await changes.write();
		tx.delete(ref);
	});
	invalidatePublicCatalog(db, 'filaments');
}
