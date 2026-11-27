import { createContext } from 'svelte';
import type { FirebaseAccess } from '#lib/firebase/access.js';

export const [getAccessContext, setAccessContext] = createContext<{
	readonly status: FirebaseAccess;
	readonly busy: boolean;
	readonly message: string;
	readonly openingCatalog: boolean;
	signIn: () => Promise<void>;
	explore: () => Promise<void>;
}>();
