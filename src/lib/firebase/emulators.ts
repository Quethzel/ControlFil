import { getApps, initializeApp } from 'firebase/app';
import { connectAuthEmulator, getAuth } from 'firebase/auth';
import { connectFirestoreEmulator, getFirestore } from 'firebase/firestore';
import config from '../../../firebase.json' with { type: 'json' };

export const demoProjectId = 'demo-filbase';
export const firestoreEmulator = config.emulators.firestore;

export function connectEmulators() {
	const existing = getApps().find((app) => app.name === demoProjectId);
	if (existing) return { app: existing, auth: getAuth(existing), db: getFirestore(existing) };

	const { host, port } = config.emulators.auth;
	const app = initializeApp(
		{ projectId: demoProjectId, apiKey: 'demo-api-key', authDomain: host },
		demoProjectId
	);
	const auth = getAuth(app);
	connectAuthEmulator(auth, `http://${host}:${port}`, { disableWarnings: true });
	const db = getFirestore(app);
	connectFirestoreEmulator(db, firestoreEmulator.host, firestoreEmulator.port);
	return { app, auth, db };
}
