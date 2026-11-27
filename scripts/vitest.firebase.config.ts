import { defineConfig } from 'vitest/config';

export default defineConfig({
	test: {
		include: ['src/lib/firebase/*.emulator.ts'],
		expect: { requireAssertions: true },
		testTimeout: 20_000,
		hookTimeout: 20_000
	}
});
