// See https://svelte.dev/docs/kit/types#app.d.ts
// for information about these interfaces
declare global {
	const __APP_VERSION__: string;

	namespace App {
		// interface Error {}
		interface Locals {
			admin: boolean;
		}
		// interface PageData {}
		interface PageState {
			firebaseNotice?: 'filamentSaved' | 'filamentDeleted';
		}
		// interface Platform {}
	}
}

export {};
