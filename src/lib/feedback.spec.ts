import { afterEach, describe, expect, it, vi } from 'vitest';
import {
	playCarouselClick,
	readSoundPreference,
	resetSoundMemoryForTests,
	setSoundPreference,
	SOUND_CHANGE_EVENT,
	SOUND_STORAGE_KEY,
	triggerCarouselHaptic
} from './feedback.js';

function createStorageBrowser(initial?: string) {
	const storage = new Map<string, string>();
	if (initial !== undefined) storage.set(SOUND_STORAGE_KEY, initial);
	const dispatched: Event[] = [];
	const localStorage = {
		getItem: (key: string) => storage.get(key) ?? null,
		setItem: (key: string, value: string) => storage.set(key, value),
		removeItem: (key: string) => storage.delete(key)
	};
	const dispatchEvent = (event: Event) => {
		dispatched.push(event);
		return true;
	};
	vi.stubGlobal('window', { localStorage, dispatchEvent });
	return { localStorage, dispatched };
}

afterEach(() => {
	resetSoundMemoryForTests();
	vi.unstubAllGlobals();
});

describe('carousel sound preference', () => {
	it('defaults to enabled when storage is empty or unrecognized', () => {
		createStorageBrowser();
		expect(readSoundPreference()).toBe(true);

		createStorageBrowser('unexpected');
		expect(readSoundPreference()).toBe(true);
	});

	it('persists on/off changes and dispatches a change event', () => {
		const { localStorage, dispatched } = createStorageBrowser();

		setSoundPreference(false);
		expect(localStorage.getItem(SOUND_STORAGE_KEY)).toBe('off');
		expect(readSoundPreference()).toBe(false);
		expect(dispatched).toHaveLength(1);
		expect(dispatched[0].type).toBe(SOUND_CHANGE_EVENT);

		setSoundPreference(true);
		expect(localStorage.getItem(SOUND_STORAGE_KEY)).toBe('on');
		expect(readSoundPreference()).toBe(true);
		expect(dispatched).toHaveLength(2);
	});

	it('keeps working in memory when storage access is denied', () => {
		vi.stubGlobal('window', {
			get localStorage() {
				throw new Error('Storage denied');
			}
		});

		expect(readSoundPreference()).toBe(true);
		setSoundPreference(false);
		expect(readSoundPreference()).toBe(false);
		setSoundPreference(true);
		expect(readSoundPreference()).toBe(true);
	});

	it('does not play clicks when sound is disabled unless forced', () => {
		createStorageBrowser('off');
		expect(playCarouselClick()).toBe(false);
	});
});

describe('carousel haptic feedback', () => {
	it('uses navigator.vibrate when available', () => {
		const vibrate = vi.fn();
		vi.stubGlobal('navigator', { vibrate });

		triggerCarouselHaptic(true);
		expect(vibrate).toHaveBeenCalledWith(8);
	});

	it('fails gracefully when neither vibrate nor iOS switch haptics exist', () => {
		vi.stubGlobal('navigator', {});
		expect(() => triggerCarouselHaptic(true)).not.toThrow();
	});
});
