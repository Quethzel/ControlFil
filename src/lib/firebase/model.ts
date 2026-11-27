import { Timestamp } from 'firebase/firestore';
import { z } from 'zod';
import { filamentSchema } from '../schemas/filament.js';

export const catalogId = z.string().regex(/^[A-Za-z0-9_-]{1,120}$/);
export const filamentCode = z.string().regex(/^FIL-\d{3,}$/);
export const catalogEntry = z.object({ name: z.string().trim().min(1) });
export const familyDocument = catalogEntry.extend({ manufacturerId: catalogId });

export type ManufacturerDocument = z.infer<typeof catalogEntry>;
export type FamilyDocument = z.infer<typeof familyDocument>;
export type MaterialDocument = z.infer<typeof catalogEntry>;
export type FinishDocument = z.infer<typeof catalogEntry>;

export const firestoreFilamentInput = filamentSchema.extend({
	familyId: catalogId,
	materialId: catalogId,
	finishId: catalogId
});
export type NewFirestoreFilament = z.input<typeof firestoreFilamentInput>;

export const firestoreFilamentDocument = firestoreFilamentInput.extend({
	id: z.uuid(),
	available: z.boolean(),
	externalId: z.string().nullable(),
	notes: z.string().nullable(),
	createdAt: z.instanceof(Timestamp),
	updatedAt: z.instanceof(Timestamp)
});
export type FilamentDocument = z.infer<typeof firestoreFilamentDocument>;

export const filamentCounter = z.object({ lastValue: z.int().positive(), code: filamentCode });
export type CounterDocument = z.infer<typeof filamentCounter>;
