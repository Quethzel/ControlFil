import { z } from 'zod';
export const hexSchema = z
	.string()
	.trim()
	.regex(/^#[0-9a-fA-F]{6}$/, 'Usa un color HEX de seis dígitos, como #A5B9AC.')
	.transform((s) => s.toUpperCase());
export const filamentSchema = z.object({
	colorName: z
		.string()
		.trim()
		.min(1, 'Escribe el nombre comercial del color.')
		.max(200, 'Usa un nombre de hasta 200 caracteres.'),
	hexColor: hexSchema,
	externalId: z
		.string()
		.trim()
		.max(200, 'Usa un código de hasta 200 caracteres.')
		.nullable()
		.optional(),
	available: z.boolean().default(true),
	notes: z.string().trim().max(10000, 'Usa notas de hasta 10 000 caracteres.').nullable().optional()
});
