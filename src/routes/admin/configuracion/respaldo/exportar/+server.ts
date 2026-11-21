import { getDatabase } from '#lib/server/db/runtime.js';
import { exportBackup } from '#lib/server/backup/service.js';

export function GET() {
	const backup = exportBackup(getDatabase(), __APP_VERSION__);
	const date = backup.exportedAt.slice(0, 10);
	return new Response(`${JSON.stringify(backup, null, 2)}\n`, {
		headers: {
			'content-type': 'application/json; charset=utf-8',
			'content-disposition': `attachment; filename="filbase-respaldo-${date}.json"`,
			'cache-control': 'no-store'
		}
	});
}
