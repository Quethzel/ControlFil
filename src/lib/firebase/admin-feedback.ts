import { FirebaseError } from 'firebase/app';
import { z } from 'zod';
import { AdminInputError } from './admin-catalogs.js';

export function adminError(error: unknown, fallback: string) {
	if (error instanceof AdminInputError) return error.message;
	if (error instanceof z.ZodError) return error.issues[0]?.message ?? fallback;
	if (error instanceof FirebaseError && error.code === 'permission-denied') {
		return 'Firestore rechazó la operación. Comprueba tu acceso y vuelve a cargar los datos.';
	}
	return fallback;
}
