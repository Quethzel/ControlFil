import { fail } from '@sveltejs/kit';
import { getDatabase } from '#lib/server/db/runtime.js';
import {
	BackupValidationError,
	parseBackup,
	restoreBackup,
	summarizeBackup
} from '#lib/server/backup/service.js';
import type { Actions } from './$types';

const MAX_BACKUP_BYTES = 10 * 1024 * 1024;

async function readBackup(request: Request) {
	const form = await request.formData();
	const file = form.get('backup');
	if (!(file instanceof File) || file.size === 0)
		throw new BackupValidationError('Selecciona un archivo JSON de respaldo.');
	if (file.size > MAX_BACKUP_BYTES)
		throw new BackupValidationError('El respaldo supera el límite de 10 MB.');
	return { text: await file.text(), confirmed: form.get('confirm') === 'restore' };
}

function invalid(error: unknown) {
	return fail(400, {
		error:
			error instanceof BackupValidationError ? error.message : 'No se pudo validar el respaldo.'
	});
}

export const actions: Actions = {
	preview: async ({ request }) => {
		try {
			return { preview: summarizeBackup(parseBackup((await readBackup(request)).text)) };
		} catch (error) {
			return invalid(error);
		}
	},
	restore: async ({ request }) => {
		try {
			const upload = await readBackup(request);
			if (!upload.confirmed)
				throw new BackupValidationError('Confirma expresamente la restauración del catálogo.');
			const summary = restoreBackup(getDatabase(), upload.text);
			return { restored: summary };
		} catch (error) {
			if (error instanceof BackupValidationError) return invalid(error);
			console.error('Backup restore failed', error);
			return fail(500, {
				error: 'No se pudo restaurar el respaldo. Los datos actuales no fueron modificados.'
			});
		}
	}
};
