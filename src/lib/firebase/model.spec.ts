import { expect, it } from 'vitest';
import { firestoreFilamentInput } from './model.js';

const input = {
	familyId: 'demo-family',
	materialId: 'demo-pla',
	finishId: 'demo-matte',
	colorName: 'Verde de prueba',
	hexColor: '#a5b9ac',
	externalId: '001-ABC'
};

it('normaliza HEX y conserva los ceros iniciales del ID externo', () => {
	expect(firestoreFilamentInput.parse(input)).toMatchObject({
		hexColor: '#A5B9AC',
		externalId: '001-ABC',
		available: true
	});
});

it.each([{ colorName: ' ' }, { hexColor: '#ABCD' }, { hexColor: '#FFFFFFFF' }, { materialId: 0 }])(
	'rechaza campos inválidos del filamento (%j)',
	(fields) => {
		expect(firestoreFilamentInput.safeParse({ ...input, ...fields }).success).toBe(false);
	}
);

it.each([
	{ path: 'colorName', value: '   ', message: 'Escribe el nombre comercial del color.' },
	{ path: 'colorName', value: 'A'.repeat(201), message: 'Usa un nombre de hasta 200 caracteres.' },
	{ path: 'externalId', value: 'A'.repeat(201), message: 'Usa un código de hasta 200 caracteres.' },
	{ path: 'notes', value: 'A'.repeat(10001), message: 'Usa notas de hasta 10 000 caracteres.' }
])('explica en español el error de $path: $message', ({ path, value, message }) => {
	const result = firestoreFilamentInput.safeParse({ ...input, [path]: value });
	expect(result.error?.issues).toEqual([expect.objectContaining({ path: [path], message })]);
});
