export const SOUND_STORAGE_KEY = 'filbase-carousel-sound';
export const SOUND_CHANGE_EVENT = 'filbase:soundchange';

let memoryPreference: boolean | undefined;
let audioContext: AudioContext | null = null;
let clickBuffer: AudioBuffer | null = null;
let lastClickAt = 0;
let hapticLabel: HTMLLabelElement | null = null;

type WebkitAudioWindow = Window & {
	webkitAudioContext?: typeof AudioContext;
};

export function readSoundPreference(): boolean {
	if (typeof window !== 'undefined') {
		try {
			const stored = window.localStorage.getItem(SOUND_STORAGE_KEY);
			if (stored === 'off') return false;
			if (stored === 'on') return true;
			if (memoryPreference !== undefined) return memoryPreference;
			return true;
		} catch {
			return memoryPreference ?? true;
		}
	}
	return memoryPreference ?? true;
}

export function setSoundPreference(enabled: boolean): void {
	memoryPreference = enabled;

	if (typeof window !== 'undefined') {
		try {
			window.localStorage.setItem(SOUND_STORAGE_KEY, enabled ? 'on' : 'off');
		} catch {
			// The current session can still apply the chosen sound preference.
		}

		if (typeof window.dispatchEvent === 'function' && typeof CustomEvent !== 'undefined') {
			window.dispatchEvent(new CustomEvent<boolean>(SOUND_CHANGE_EVENT, { detail: enabled }));
		}
	}
}

export function resetSoundMemoryForTests(): void {
	memoryPreference = undefined;
	lastClickAt = 0;
}

function getAudioContext(): AudioContext | null {
	if (typeof window === 'undefined') return null;
	if (audioContext) return audioContext;
	const AudioCtx = window.AudioContext ?? (window as WebkitAudioWindow).webkitAudioContext;
	if (!AudioCtx) return null;
	try {
		audioContext = new AudioCtx();
		return audioContext;
	} catch {
		return null;
	}
}

function getClickBuffer(ctx: AudioContext): AudioBuffer {
	if (clickBuffer && clickBuffer.sampleRate === ctx.sampleRate) return clickBuffer;
	const length = Math.max(1, Math.round(ctx.sampleRate * 0.01));
	const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
	const data = buffer.getChannelData(0);
	for (let i = 0; i < length; i++) {
		const envelope = Math.pow(1 - i / length, 2.8);
		data[i] = (Math.random() * 2 - 1) * envelope;
	}
	clickBuffer = buffer;
	return buffer;
}

export function unlockCarouselAudio(): void {
	if (!readSoundPreference()) return;
	const ctx = getAudioContext();
	if (ctx && ctx.state === 'suspended') {
		void ctx.resume().catch(() => {});
	}
}

export function playCarouselClick(options?: { force?: boolean }): boolean {
	if (!options?.force && !readSoundPreference()) return false;
	const nowMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
	if (!options?.force && nowMs - lastClickAt < 36) return false;

	const ctx = getAudioContext();
	if (!ctx) return false;
	if (ctx.state === 'suspended') {
		void ctx.resume().catch(() => {});
	}
	if (ctx.state !== 'running') return false;

	lastClickAt = nowMs;
	const start = ctx.currentTime;

	// Subtle mechanical detent: brief filtered transient + soft damped tone.
	const noise = ctx.createBufferSource();
	noise.buffer = getClickBuffer(ctx);
	const filter = ctx.createBiquadFilter();
	filter.type = 'bandpass';
	filter.frequency.setValueAtTime(2400, start);
	filter.Q.setValueAtTime(2.2, start);

	const noiseGain = ctx.createGain();
	noiseGain.gain.setValueAtTime(0.001, start);
	noiseGain.gain.linearRampToValueAtTime(0.055, start + 0.0012);
	noiseGain.gain.exponentialRampToValueAtTime(0.0001, start + 0.011);

	noise.connect(filter);
	filter.connect(noiseGain);
	noiseGain.connect(ctx.destination);
	noise.start(start);
	noise.stop(start + 0.012);

	const osc = ctx.createOscillator();
	osc.type = 'triangle';
	osc.frequency.setValueAtTime(920, start);
	osc.frequency.exponentialRampToValueAtTime(420, start + 0.014);

	const oscGain = ctx.createGain();
	oscGain.gain.setValueAtTime(0.001, start);
	oscGain.gain.linearRampToValueAtTime(0.032, start + 0.001);
	oscGain.gain.exponentialRampToValueAtTime(0.0001, start + 0.015);

	osc.connect(oscGain);
	oscGain.connect(ctx.destination);
	osc.start(start);
	osc.stop(start + 0.016);

	return true;
}

export function supportsNativeSwitch(): boolean {
	return typeof HTMLInputElement !== 'undefined' && 'switch' in HTMLInputElement.prototype;
}

function getIosHapticLabel(): HTMLLabelElement | null {
	if (typeof document === 'undefined' || !document.body) return null;
	if (hapticLabel && hapticLabel.isConnected) return hapticLabel;
	const label = document.createElement('label');
	label.setAttribute('aria-hidden', 'true');
	label.style.cssText =
		'position:fixed;inset-block-start:-100px;inset-inline-start:-100px;width:1px;height:1px;opacity:0;pointer-events:none;overflow:hidden;';
	const input = document.createElement('input');
	input.type = 'checkbox';
	input.setAttribute('switch', '');
	input.tabIndex = -1;
	label.appendChild(input);
	document.body.appendChild(label);
	hapticLabel = label;
	return label;
}

export function triggerCarouselHaptic(discreteGesture = false): void {
	if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
		try {
			navigator.vibrate(8);
			return;
		} catch {
			// Ignore vibration permission or unsupported platform errors.
		}
	}
	if (discreteGesture && supportsNativeSwitch()) {
		try {
			getIosHapticLabel()?.click();
		} catch {
			// Best-effort Taptic Engine feedback on iOS Safari 17.4+.
		}
	}
}
