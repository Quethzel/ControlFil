import { render } from 'svelte/server';
import { describe, expect, it, vi } from 'vitest';
import AppInfoDialog from './components/AppInfoDialog.svelte';
import * as notes from './release-notes.js';

describe('release notes', () => {
	it.each(Object.entries(notes.releaseNotes))(
		'returns the notes stored for %s under their own version',
		(version, note) => {
			expect(note.version).toBe(version);
			expect(notes.getReleaseNote(version)).toBe(note);
		}
	);

	it('uses the official v1.0.2 publication date', () => {
		expect(notes.getReleaseNote('1.0.2')?.publishedOn).toBe('2026-11-30');
	});

	it('does not substitute another release for a version without notes', () => {
		expect(notes.getReleaseNote('0.0.0-unpublished')).toBeUndefined();
	});

	it('renders the installed version and an informational status when its notes are missing', () => {
		const lookup = vi.spyOn(notes, 'getReleaseNote').mockReturnValueOnce(undefined);
		try {
			const { body } = render(AppInfoDialog);
			expect(lookup).toHaveBeenCalledWith(__APP_VERSION__);
			expect(body).toContain(`Versión v${__APP_VERSION__}`);
			expect(body).toMatch(
				/<p\b[^>]*\brole="status"[^>]*>\s*Todavía no hay notas locales para esta versión\./
			);
			expect(body).not.toContain('<time');
		} finally {
			lookup.mockRestore();
		}
	});
});
