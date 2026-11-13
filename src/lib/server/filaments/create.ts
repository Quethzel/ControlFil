import { randomUUID } from 'node:crypto';
import { eq, sql } from 'drizzle-orm';
import { filamentSchema } from '../../schemas/filament.js';
import { counters, filaments } from '../db/schema.js';
import type { Connection } from '../db/connection.js';

// Internal service only. Administrative HTTP actions must authorize before calling it.
export function createFilament(connection: Connection, input: unknown) {
	const data = filamentSchema.parse(input);
	return connection.db.transaction(
		(tx) => {
			tx.insert(counters).values({ name: 'filament', lastValue: 0 }).onConflictDoNothing().run();
			const counter = tx
				.update(counters)
				.set({ lastValue: sql`${counters.lastValue} + 1` })
				.where(eq(counters.name, 'filament'))
				.returning()
				.get()!;
			const now = Date.now();
			return tx
				.insert(filaments)
				.values({
					...data,
					id: randomUUID(),
					code: `FIL-${String(counter.lastValue).padStart(3, '0')}`,
					createdAt: now,
					updatedAt: now
				})
				.returning()
				.get()!;
		},
		{ behavior: 'immediate' }
	);
}
