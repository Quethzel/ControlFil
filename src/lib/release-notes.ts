export type ReleaseNote = {
	version: string;
	publishedOn: string;
	summary: string;
	changes: readonly string[];
};

export const releaseNotes: Readonly<Record<string, ReleaseNote>> = {
	'1.1.0': {
		version: '1.1.0',
		publishedOn: '2026-12-01',
		summary: 'Primera actualización funcional posterior a la publicación estable de FILBASE.',
		changes: [
			'Navigation de cuenta simplificada, mostrando nombre y primer apellido.',
			'Acceso de invitados representado únicamente mediante el icono de cuenta.',
			'Nuevo control de tema claro/oscuro directamente en la cabecera, disponible sin iniciar sesión.',
			'Footer minimalista con información de versión.',
			'Nueva ventana de información con secciones About y Release notes.',
			'La vista rápida de filamentos ahora se cierra al pulsar fuera del panel.',
			'Interfaz más limpia mediante la eliminación de bordes en cabecera, footer y controles de búsqueda.'
		]
	}
};

export function getReleaseNote(version: string): ReleaseNote | undefined {
	return releaseNotes[version];
}
