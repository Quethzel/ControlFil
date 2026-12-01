export type ReleaseNote = {
	version: string;
	publishedOn: string;
	summary: string;
	changes: readonly string[];
};

export const releaseNotes: Readonly<Record<string, ReleaseNote>> = {
	'1.0.2': {
		version: '1.0.2',
		publishedOn: '2026-11-30',
		summary:
			'Versión de mantenimiento que corrige un problema de compilación detectado durante la publicación automatizada.',
		changes: [
			'Corrige el modo de Firebase Emulator durante el postbuild de SvelteKit.',
			'Mejora la compatibilidad del build con el entorno limpio de GitHub Actions.',
			'Conserva las validaciones estrictas del build de producción y no cambia la interfaz ni el catálogo.'
		]
	}
};

export function getReleaseNote(version: string): ReleaseNote | undefined {
	return releaseNotes[version];
}
