<script lang="ts">
	import { onMount } from 'svelte';
	import {
		playCarouselClick,
		readSoundPreference,
		setSoundPreference,
		SOUND_CHANGE_EVENT,
		SOUND_STORAGE_KEY,
		supportsNativeSwitch,
		unlockCarouselAudio
	} from '#lib/feedback.js';

	let enabled = $state<boolean>();
	let nativeSwitch = $state(false);
	const switchAttrs = { switch: '' } as Record<string, string>;

	onMount(() => {
		nativeSwitch = supportsNativeSwitch();
		const update = () => (enabled = readSoundPreference());
		const updateFromStorage = (event: StorageEvent) => {
			if (event.key === SOUND_STORAGE_KEY) update();
		};
		update();
		window.addEventListener(SOUND_CHANGE_EVENT, update);
		window.addEventListener('storage', updateFromStorage);
		return () => {
			window.removeEventListener(SOUND_CHANGE_EVENT, update);
			window.removeEventListener('storage', updateFromStorage);
		};
	});

	function handleChange(next: boolean) {
		setSoundPreference(next);
		enabled = next;
		if (next) {
			unlockCarouselAudio();
			playCarouselClick({ force: true });
		}
	}
</script>

<section class="account-setting" aria-labelledby="sound-heading">
	<div class="account-row">
		<h2 id="sound-heading">Sonido de carrusel</h2>
		<div class="sound-setting">
			<label class="sound-toggle">
				{#if nativeSwitch}
					<input
						id="carousel-sound"
						class="native-switch"
						type="checkbox"
						{...switchAttrs}
						checked={enabled ?? true}
						disabled={enabled === undefined}
						aria-labelledby="sound-heading"
						aria-describedby="sound-help"
						onchange={({ currentTarget }) => handleChange(currentTarget.checked)}
					/>
				{:else}
					<input
						id="carousel-sound"
						class="fallback-switch"
						type="checkbox"
						role="switch"
						checked={enabled ?? true}
						disabled={enabled === undefined}
						aria-labelledby="sound-heading"
						aria-describedby="sound-help"
						onchange={({ currentTarget }) => handleChange(currentTarget.checked)}
					/>
				{/if}
				<span>{enabled === false ? 'Desactivado' : 'Activado'}</span>
			</label>
			<p id="sound-help" class="muted">
				Clic sutil al deslizar tarjetas en móvil. Se guarda en este navegador.
			</p>
		</div>
	</div>
</section>

<style>
	.account-setting {
		border-bottom: 1px solid var(--border);
		padding: 15px 12px;
	}
	.account-row {
		display: grid;
		grid-template-columns: minmax(100px, 1fr) minmax(0, 2fr) auto;
		gap: 12px;
		align-items: center;
		font-size: 14px;
	}
	.account-row h2 {
		margin: 0;
		font: inherit;
		font-weight: 600;
	}
	.sound-toggle {
		display: inline-flex;
		align-items: center;
		gap: 10px;
		min-height: 44px;
		cursor: pointer;
	}
	.native-switch {
		accent-color: var(--accent);
		margin: 0;
		cursor: pointer;
	}
	.native-switch:focus-visible {
		outline: 3px solid var(--focus);
		outline-offset: 4px;
	}
	.fallback-switch {
		appearance: none;
		position: relative;
		width: 40px;
		height: 24px;
		margin: 0;
		border-radius: 20px;
		background: var(--switch-off);
		cursor: pointer;
		flex-shrink: 0;
		transition: background 0.15s;
	}
	.fallback-switch::after {
		content: '';
		position: absolute;
		top: 3px;
		left: 3px;
		width: 18px;
		height: 18px;
		border-radius: 50%;
		background: var(--primary-text);
		box-shadow: 0 1px 3px var(--shadow);
		transition: transform 0.15s;
	}
	.fallback-switch:checked {
		background: var(--accent);
	}
	.fallback-switch:checked::after {
		transform: translateX(16px);
	}
	.fallback-switch:focus-visible {
		outline: 3px solid var(--focus);
		outline-offset: 4px;
	}
	.sound-setting p {
		margin: 4px 0 0;
	}
	@media (prefers-reduced-motion: reduce) {
		.fallback-switch,
		.fallback-switch::after {
			transition: none;
		}
	}
	@media (max-width: 640px) {
		.account-row {
			grid-template-columns: minmax(0, 1fr);
		}
	}
</style>
