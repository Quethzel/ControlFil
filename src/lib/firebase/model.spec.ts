import { Timestamp } from 'firebase/firestore';
import { expect, it } from 'vitest';
import { formatDryingConditions, formatPrintTemp } from '../schemas/filament.js';
import { firestoreFilamentDocument, firestoreFilamentInput } from './model.js';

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

it('acepta parámetros térmicos válidos como números o texto y cadenas vacías como null', () => {
	expect(
		firestoreFilamentInput.parse({
			...input,
			printTempMinC: '190',
			printTempMaxC: '230',
			dryingTempC: '55',
			dryingHours: '8'
		})
	).toMatchObject({
		printTempMinC: 190,
		printTempMaxC: 230,
		dryingTempC: 55,
		dryingHours: 8
	});

	expect(
		firestoreFilamentInput.parse({
			...input,
			printTempMinC: 210,
			printTempMaxC: 210,
			dryingTempC: '',
			dryingHours: ''
		})
	).toMatchObject({
		printTempMinC: 210,
		printTempMaxC: 210,
		dryingTempC: null,
		dryingHours: null
	});
});

it('normaliza documentos legados sin parámetros térmicos a null', () => {
	const parsed = firestoreFilamentDocument.parse({
		...input,
		id: '11111111-1111-4111-8111-111111111111',
		hexColor: '#A5B9AC',
		externalId: null,
		notes: null,
		available: true,
		createdAt: Timestamp.now(),
		updatedAt: Timestamp.now()
	});
	expect(parsed).toMatchObject({
		printTempMinC: null,
		printTempMaxC: null,
		dryingTempC: null,
		dryingHours: null
	});
});

it.each([
	{ colorName: ' ' },
	{ hexColor: '#ABCD' },
	{ hexColor: '#FFFFFFFF' },
	{ materialId: 0 },
	{ printTempMinC: '190', printTempMaxC: '' },
	{ printTempMinC: '', printTempMaxC: '230' },
	{ printTempMinC: '240', printTempMaxC: '220' },
	{ printTempMinC: '99', printTempMaxC: '220' },
	{ printTempMinC: '190', printTempMaxC: '501' },
	{ printTempMinC: '190.5', printTempMaxC: '230' },
	{ dryingTempC: '55', dryingHours: '' },
	{ dryingTempC: '', dryingHours: '8' },
	{ dryingTempC: '19', dryingHours: '8' },
	{ dryingTempC: '201', dryingHours: '8' },
	{ dryingTempC: '55', dryingHours: '0' },
	{ dryingTempC: '55', dryingHours: '73' },
	{ dryingTempC: '55', dryingHours: 'abc' }
])('rechaza campos inválidos del filamento (%j)', (fields) => {
	expect(firestoreFilamentInput.safeParse({ ...input, ...fields }).success).toBe(false);
});

it('formatea temperatura de impresión y condiciones de secado', () => {
	expect(formatPrintTemp(190, 230)).toBe('190–230 °C');
	expect(formatPrintTemp(210, 210)).toBe('210 °C');
	expect(formatPrintTemp(null, null)).toBeNull();
	expect(formatDryingConditions(55, 8)).toBe('55 °C, 8 h');
	expect(formatDryingConditions(null, null)).toBeNull();
});
