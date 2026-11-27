import { doc, getDocFromServer, type Firestore } from 'firebase/firestore';
import { filamentCode, firestoreFilamentDocument } from './model.js';

export async function getFirestoreFilament(db: Firestore, code: string) {
	if (!filamentCode.safeParse(code).success) return null;
	const snapshot = await getDocFromServer(doc(db, 'filaments', code));
	return snapshot.exists() ? { ...firestoreFilamentDocument.parse(snapshot.data()), code } : null;
}
