import { z } from 'zod';
export const hexSchema = z
	.string()
	.trim()
	.regex(/^#[0-9a-fA-F]{6}$/, 'Usa un color HEX de seis dígitos, como #A5B9AC.')
	.transform((s) => s.toUpperCase());
export const filamentSchema = z.object({
	familyId: z.number().int().positive(),
	materialId: z.number().int().positive(),
	finishId: z.number().int().positive(),
	colorName: z.string().trim().min(1).max(200),
	hexColor: hexSchema,
	externalId: z.string().trim().max(200).nullable().optional(),
	available: z.boolean().default(true),
	notes: z.string().trim().max(10000).nullable().optional()
});
