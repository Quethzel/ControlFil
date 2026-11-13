import { resolve } from 'node:path';
import { openDatabase, migrateDatabase } from '../src/lib/server/db/connection.js';
import {
	manufacturers,
	families,
	materials,
	finishes,
	filaments
} from '../src/lib/server/db/schema.js';
import { createFilament } from '../src/lib/server/filaments/create.js';
const path = process.env.DATABASE_PATH || './data/demo.db';
if (!resolve(path).endsWith('/demo.db'))
	throw new Error('Los datos de demostración solo se cargan en un archivo llamado demo.db.');
const c = openDatabase(path);
try {
	migrateDatabase(c);
	if (c.db.select().from(filaments).all().length)
		throw new Error('La base de demostración ya contiene registros. No se modificó.');
	c.db.transaction(() => {
		const brand1 = c.db.insert(manufacturers).values({ name: 'Bambu Lab' }).returning().get()!;
		const brand2 = c.db.insert(manufacturers).values({ name: 'Polymaker' }).returning().get()!;
		const pla = c.db.insert(materials).values({ name: 'PLA' }).returning().get()!;
		const petg = c.db.insert(materials).values({ name: 'PETG' }).returning().get()!;
		const matte = c.db.insert(finishes).values({ name: 'Mate' }).returning().get()!;
		const glossy = c.db.insert(finishes).values({ name: 'Brillante' }).returning().get()!;
		const f1 = c.db
			.insert(families)
			.values({ name: 'PLA Basic', manufacturerId: brand1.id })
			.returning()
			.get()!;
		const f2 = c.db
			.insert(families)
			.values({ name: 'PolyLite', manufacturerId: brand2.id })
			.returning()
			.get()!;
		const f3 = c.db
			.insert(families)
			.values({ name: 'PETG HF', manufacturerId: brand1.id })
			.returning()
			.get()!;
		const colors = [
			['Salvia', '#A5B9AC'],
			['Jade White', '#E8E5D9'],
			['Terracota', '#BB6D51'],
			['Azul niebla', '#7D94A2'],
			['Grafito', '#343639'],
			['Mostaza', '#C8A356'],
			['Lavanda', '#B1A7BF'],
			['Gris piedra', '#C5C7C4'],
			['Rosa arcilla', '#C69992'],
			['Verde bosque', '#4D665A'],
			['Azul profundo', '#344F72'],
			['Arena', '#D6C5A8'],
			['Blanco puro', '#FFFFFF'],
			['Negro', '#181818'],
			['Verde agua', '#81B7AC'],
			['Coral', '#D37B68']
		];
		colors.forEach(([colorName, hexColor], i) =>
			createFilament(c, {
				familyId: i % 3 === 0 ? f2.id : i % 3 === 2 ? f3.id : f1.id,
				materialId: i % 3 === 2 ? petg.id : pla.id,
				finishId: i % 3 === 2 ? glossy.id : matte.id,
				colorName,
				hexColor,
				externalId: `DEMO-${String(i + 1).padStart(3, '0')}`,
				available: i !== 6 && i !== 11,
				notes:
					'Registro ficticio para probar ControlFil. El color y los datos comerciales no están verificados.'
			})
		);
	});
	console.log(
		`16 registros ficticios creados en ${path}. No son tu inventario ni datos de producto verificados.`
	);
} finally {
	c.close();
}
