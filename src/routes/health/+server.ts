import { json } from '@sveltejs/kit';

// Liveness only: does not claim that the catalog or database is ready.
export function GET() {
	return json(
		{ status: 'ok', application: 'ControlFil' },
		{
			headers: { 'cache-control': 'no-store' }
		}
	);
}
