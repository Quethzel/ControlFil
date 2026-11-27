import { FirebaseError } from 'firebase/app';
import {
	getDocFromServer,
	runTransaction,
	snapshotEqual,
	type DocumentReference,
	type DocumentSnapshot,
	type Firestore,
	type Transaction
} from 'firebase/firestore';

type AdminTransaction = {
	get(ref: DocumentReference): Promise<DocumentSnapshot>;
} & Pick<Transaction, 'set' | 'update' | 'delete'>;

export async function runAdminTransaction<T>(
	db: Firestore,
	operation: (tx: AdminTransaction) => Promise<T>
): Promise<T> {
	let reads = new Map<string, DocumentSnapshot>();
	let planned = false;
	for (let attempt = 1; ; attempt += 1) {
		try {
			return await runTransaction(db, async (tx) => {
				reads = new Map();
				planned = false;
				const value = await operation({
					async get(ref) {
						const snapshot = await tx.get(ref);
						reads.set(ref.path, snapshot);
						return snapshot;
					},
					set: tx.set.bind(tx),
					update: tx.update.bind(tx),
					delete: tx.delete.bind(tx)
				});
				planned = true;
				return value;
			});
		} catch (error) {
			// Rules can reject a stale commit before Firestore reports its failed preconditions.
			// Try a fresh plan only if server reads confirm an actual concurrent change.
			if (
				!planned ||
				attempt >= 5 ||
				!(error instanceof FirebaseError) ||
				error.code !== 'permission-denied'
			)
				throw error;
			const changed = await Promise.all(
				[...reads.values()].map(
					async (original) => !snapshotEqual(original, await getDocFromServer(original.ref))
				)
			).catch(() => []);
			if (!changed.some(Boolean)) throw error;
		}
	}
}
export type { AdminTransaction };
