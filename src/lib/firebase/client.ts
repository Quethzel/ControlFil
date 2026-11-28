import { getApp, getApps, initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { connectEmulators } from './emulators.js';

export function getFirebaseClient() {
	if (!__FIREBASE_CONFIG__) return connectEmulators();
	const app = getApps().length ? getApp() : initializeApp(__FIREBASE_CONFIG__);
	return { auth: getAuth(app), db: getFirestore(app) };
}
