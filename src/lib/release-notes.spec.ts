import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { getReleaseNote, releaseNotes } from './release-notes.js';

const appPackage = JSON.parse(
	readFileSync(new URL('../../package.json', import.meta.url), 'utf8')
) as { version: string };

describe('release notes', () => {
	it('provides notes for the installed version only under its own version', () => {
		const note = getReleaseNote(appPackage.version);
		expect(note).toBeDefined();
		expect(note?.version).toBe(appPackage.version);
		expect(Object.keys(releaseNotes)).toContain(appPackage.version);
	});

	it('uses the official v1.0.2 publication date and does not substitute another release', () => {
		expect(getReleaseNote('1.0.2')?.publishedOn).toBe('2026-11-30');
		expect(getReleaseNote('9.9.9')).toBeUndefined();
	});
});
