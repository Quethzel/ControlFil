import {
	collection,
	doc,
	getDocFromServer,
	getDocsFromServer,
	type Firestore
} from 'firebase/firestore';
import { getFirestoreFilament } from './catalog.js';
import { catalogEntry, familyDocument, firestoreFilamentDocument } from './model.js';

export async function listPublicFilaments(db: Firestore) {
	const snapshot = await getDocsFromServer(collection(db, 'filaments'));
	return snapshot.docs
		.map((document) => ({
			...firestoreFilamentDocument.parse(document.data()),
			code: document.id
		}))
		.sort((a, b) => Number(a.code.slice(4)) - Number(b.code.slice(4)));
}

export async function getPublicFilament(db: Firestore, code: string) {
	const item = await getFirestoreFilament(db, code);
	if (!item) return null;

	const [familySnapshot, material, finish] = await Promise.all([
		getDocFromServer(doc(db, 'families', item.familyId)),
		catalogName(db, 'materials', item.materialId),
		catalogName(db, 'finishes', item.finishId)
	]);
	const { name: family, manufacturerId } = familyDocument.parse(familySnapshot.data());
	const manufacturer = await catalogName(db, 'manufacturers', manufacturerId);
	return {
		...item,
		family,
		material,
		finish,
		manufacturer,
		createdAt: item.createdAt.toMillis(),
		updatedAt: item.updatedAt.toMillis()
	};
}

async function catalogName(db: Firestore, collection: string, id: string) {
	const snapshot = await getDocFromServer(doc(db, collection, id));
	return catalogEntry.parse(snapshot.data()).name;
}
