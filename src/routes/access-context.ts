import { createContext } from 'svelte';
import type { User } from 'firebase/auth';
import type { FirebaseAccess } from '#lib/firebase/access.js';

export const [getAccessContext, setAccessContext] = createContext<{
	readonly status: FirebaseAccess;
	readonly user: User | undefined;
	readonly busy: boolean;
	readonly message: string;
	signIn: () => Promise<void>;
	explore: () => Promise<void>;
}>();
