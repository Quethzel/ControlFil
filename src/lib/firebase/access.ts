import { FirebaseError } from 'firebase/app';
import { GoogleAuthProvider, onIdTokenChanged, signInWithPopup, type Auth } from 'firebase/auth';
import { doc, onSnapshot, type Firestore } from 'firebase/firestore';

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
	let stopMarker: (() => void) | undefined;
	const unsubscribe = onIdTokenChanged(auth, (user) => {
		stopMarker?.();
		if (!user) {
			update('guest');
			return;
		}
		update('loading');
		stopMarker = onSnapshot(
			doc(db, 'administrators', user.uid),
			{ includeMetadataChanges: true },
			(marker) => {
				if (marker.metadata.fromCache || marker.metadata.hasPendingWrites) {
					update('unavailable');
					return;
				}
				update(marker.data()?.enabled === true ? 'administrator' : 'unauthorized');
			},
			(error) =>
				update(
					error instanceof FirebaseError && error.code === 'permission-denied'
						? 'unauthorized'
						: 'unavailable'
				)
		);
	});
	return () => {
		unsubscribe();
		stopMarker?.();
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
