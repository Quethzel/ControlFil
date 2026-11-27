import { getApp, getApps, initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { connectEmulators } from './emulators.js';

export function getFirebaseClient() {
	if (import.meta.env.MODE === 'firebase') return connectEmulators();
	if (!__FIREBASE_CONFIG__) throw new Error('Falta la configuración web de Firebase.');
	const app = getApps().length ? getApp() : initializeApp(__FIREBASE_CONFIG__);
	return { auth: getAuth(app), db: getFirestore(app) };
}
