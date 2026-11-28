import { FirebaseError } from 'firebase/app';
import {
	GoogleAuthProvider,
	onIdTokenChanged,
	signInWithPopup,
	type Auth,
	type User
} from 'firebase/auth';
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
	update: (access: FirebaseAccess, user?: User) => void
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
				if (marker.data()?.enabled === true) update('administrator', user);
				else update('unauthorized');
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
