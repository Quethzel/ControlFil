import { FirebaseError } from 'firebase/app';
import { GoogleAuthProvider, onIdTokenChanged, signInWithPopup, type Auth } from 'firebase/auth';
import { doc, getDocFromServer, type Firestore } from 'firebase/firestore';

export type FirebaseAccess = 'loading' | 'guest' | 'administrator' | 'unauthorized' | 'unavailable';

export function signInWithGoogle(auth: Auth) {
	const provider = new GoogleAuthProvider();
	provider.setCustomParameters({ prompt: 'select_account' });
	return signInWithPopup(auth, provider);
}

export function observeFirebaseAccess(
	auth: Auth,
	db: Firestore,
	update: (access: FirebaseAccess) => void
) {
	let revision = 0;
	const unsubscribe = onIdTokenChanged(auth, async (user) => {
		const current = ++revision;
		if (!user) {
			update('guest');
			return;
		}

		update('loading');
		try {
			const marker = await getDocFromServer(doc(db, 'administrators', user.uid));
			if (current === revision) {
				const enabled = marker.data()?.enabled === true && !marker.metadata.hasPendingWrites;
				update(enabled ? 'administrator' : 'unauthorized');
			}
		} catch (error) {
			if (current === revision) {
				update(
					error instanceof FirebaseError && error.code === 'permission-denied'
						? 'unauthorized'
						: 'unavailable'
				);
			}
		}
	});

	return () => {
		revision += 1;
		unsubscribe();
	};
}

const guestPreferenceKey = 'filbase-firebase-guest';

export function remembersGuest() {
	try {
		return localStorage.getItem(guestPreferenceKey) === 'true';
	} catch {
		return false;
	}
}

export function rememberGuest(remember: boolean) {
	try {
		if (remember) localStorage.setItem(guestPreferenceKey, 'true');
		else localStorage.removeItem(guestPreferenceKey);
	} catch {
		// The current visit can continue even if the browser blocks storage.
	}
}
