import { z } from 'zod';

export const PRINT_TEMP_MIN_C = 100;
export const PRINT_TEMP_MAX_C = 500;
export const DRYING_TEMP_MIN_C = 20;
export const DRYING_TEMP_MAX_C = 200;
export const DRYING_HOURS_MIN = 1;
export const DRYING_HOURS_MAX = 72;

export const hexSchema = z
	.string()
	.trim()
	.regex(/^#[0-9a-fA-F]{6}$/, 'Usa un color HEX de seis dígitos, como #A5B9AC.')
	.transform((s) => s.toUpperCase());

function optionalIntField(min: number, max: number, message: string) {
	return z.preprocess((value) => {
		if (value === null || value === undefined) return null;
		if (typeof value === 'string') {
			const trimmed = value.trim();
			if (!trimmed) return null;
			if (!/^\d+$/.test(trimmed)) return Number.NaN;
			return Number(trimmed);
		}
		return value;
	}, z.number({ message }).int({ message }).min(min, { message }).max(max, { message }).nullable());
}

const printTempMessage = `Usa un número entero entre ${PRINT_TEMP_MIN_C} y ${PRINT_TEMP_MAX_C} °C.`;
const dryingTempMessage = `Usa un número entero entre ${DRYING_TEMP_MIN_C} y ${DRYING_TEMP_MAX_C} °C.`;
const dryingHoursMessage = `Usa un número entero entre ${DRYING_HOURS_MIN} y ${DRYING_HOURS_MAX} h.`;

export const filamentBaseSchema = z.object({
	colorName: z.string().trim().min(1).max(200),
	hexColor: hexSchema,
	externalId: z.string().trim().max(200).nullable().optional(),
	printTempMinC: optionalIntField(PRINT_TEMP_MIN_C, PRINT_TEMP_MAX_C, printTempMessage).optional(),
	printTempMaxC: optionalIntField(PRINT_TEMP_MIN_C, PRINT_TEMP_MAX_C, printTempMessage).optional(),
	dryingTempC: optionalIntField(DRYING_TEMP_MIN_C, DRYING_TEMP_MAX_C, dryingTempMessage).optional(),
	dryingHours: optionalIntField(DRYING_HOURS_MIN, DRYING_HOURS_MAX, dryingHoursMessage).optional(),
	available: z.boolean().default(true),
	notes: z.string().trim().max(10000).nullable().optional()
});

type ThermalFields = {
	printTempMinC?: number | null;
	printTempMaxC?: number | null;
	dryingTempC?: number | null;
	dryingHours?: number | null;
};

export function validateThermalPairs(data: ThermalFields, ctx: z.RefinementCtx) {
	const minC = data.printTempMinC ?? null;
	const maxC = data.printTempMaxC ?? null;
	if (minC !== null && maxC === null) {
		ctx.addIssue({
			code: 'custom',
			path: ['printTempMaxC'],
			message: 'Indica también la temperatura máxima.'
		});
	} else if (minC === null && maxC !== null) {
		ctx.addIssue({
			code: 'custom',
			path: ['printTempMinC'],
			message: 'Indica también la temperatura mínima.'
		});
	} else if (minC !== null && maxC !== null && minC > maxC) {
		ctx.addIssue({
			code: 'custom',
			path: ['printTempMaxC'],
			message: 'La máxima debe ser mayor o igual a la mínima.'
		});
	}

	const dryingTemp = data.dryingTempC ?? null;
	const dryingHours = data.dryingHours ?? null;
	if (dryingTemp !== null && dryingHours === null) {
		ctx.addIssue({
			code: 'custom',
			path: ['dryingHours'],
			message: 'Indica también la duración en horas.'
		});
	} else if (dryingTemp === null && dryingHours !== null) {
		ctx.addIssue({
			code: 'custom',
			path: ['dryingTempC'],
			message: 'Indica también la temperatura de secado.'
		});
	}
}

export const filamentSchema = filamentBaseSchema.superRefine(validateThermalPairs);

export function formatPrintTemp(
	minC: number | null | undefined,
	maxC: number | null | undefined
): string | null {
	if (minC == null || maxC == null) return null;
	return minC === maxC ? `${minC} °C` : `${minC}–${maxC} °C`;
}

export function formatDryingConditions(
	tempC: number | null | undefined,
	hours: number | null | undefined
): string | null {
	if (tempC == null || hours == null) return null;
	return `${tempC} °C, ${hours} h`;
}
