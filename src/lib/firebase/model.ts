import { Timestamp } from 'firebase/firestore';
import { z } from 'zod';
import {
	DRYING_HOURS_MAX,
	DRYING_HOURS_MIN,
	DRYING_TEMP_MAX_C,
	DRYING_TEMP_MIN_C,
	PRINT_TEMP_MAX_C,
	PRINT_TEMP_MIN_C,
	filamentBaseSchema,
	validateThermalPairs
} from '../schemas/filament.js';

export const catalogId = z.string().regex(/^[A-Za-z0-9_-]{1,120}$/);
export const filamentCode = z.string().regex(/^FIL-\d{3,}$/);
export const catalogEntry = z.object({ name: z.string().trim().min(1) });
export const familyDocument = catalogEntry.extend({ manufacturerId: catalogId });

export type ManufacturerDocument = z.infer<typeof catalogEntry>;
export type FamilyDocument = z.infer<typeof familyDocument>;
export type MaterialDocument = z.infer<typeof catalogEntry>;
export type FinishDocument = z.infer<typeof catalogEntry>;

const firestoreFilamentBase = filamentBaseSchema.extend({
	familyId: catalogId,
	materialId: catalogId,
	finishId: catalogId
});

export const firestoreFilamentInput = firestoreFilamentBase.superRefine(validateThermalPairs);
export type NewFirestoreFilament = z.input<typeof firestoreFilamentInput>;

export const firestoreFilamentFormFields = filamentBaseSchema
	.omit({ available: true })
	.superRefine(validateThermalPairs);

const storedOptionalInt = (min: number, max: number) =>
	z
		.number()
		.int()
		.min(min)
		.max(max)
		.nullable()
		.optional()
		.transform((value) => value ?? null);

export const firestoreFilamentDocument = firestoreFilamentBase
	.extend({
		id: z.uuid(),
		available: z.boolean(),
		externalId: z.string().nullable(),
		printTempMinC: storedOptionalInt(PRINT_TEMP_MIN_C, PRINT_TEMP_MAX_C),
		printTempMaxC: storedOptionalInt(PRINT_TEMP_MIN_C, PRINT_TEMP_MAX_C),
		dryingTempC: storedOptionalInt(DRYING_TEMP_MIN_C, DRYING_TEMP_MAX_C),
		dryingHours: storedOptionalInt(DRYING_HOURS_MIN, DRYING_HOURS_MAX),
		notes: z.string().nullable(),
		createdAt: z.instanceof(Timestamp),
		updatedAt: z.instanceof(Timestamp)
	})
	.superRefine(validateThermalPairs);
export type FilamentDocument = z.infer<typeof firestoreFilamentDocument>;

export const filamentCounter = z.object({ lastValue: z.int().positive(), code: filamentCode });
export type CounterDocument = z.infer<typeof filamentCounter>;
