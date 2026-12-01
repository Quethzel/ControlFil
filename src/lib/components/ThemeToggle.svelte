<script lang="ts">
	import { Moon, Sun } from '@lucide/svelte';
	import { onMount } from 'svelte';
	import { resolveTheme, THEME_CHANGE_EVENT, toggleTheme, type ResolvedTheme } from '#lib/theme.js';

	let current = $state<ResolvedTheme>('light');
	let media: MediaQueryList;

	function update() {
		current = resolveTheme(document.documentElement, media?.matches ?? false);
	}

	function applyStoredPreference(event: StorageEvent) {
		if (event.key !== 'filbase-theme') return;
		if (event.newValue === 'light' || event.newValue === 'dark') {
			document.documentElement.dataset.theme = event.newValue;
		} else {
			delete document.documentElement.dataset.theme;
		}
		update();
	}

	onMount(() => {
		media = window.matchMedia('(prefers-color-scheme: dark)');
		update();
		media.addEventListener('change', update);
		window.addEventListener(THEME_CHANGE_EVENT, update);
		window.addEventListener('storage', applyStoredPreference);
		return () => {
			media.removeEventListener('change', update);
			window.removeEventListener(THEME_CHANGE_EVENT, update);
			window.removeEventListener('storage', applyStoredPreference);
		};
	});

	const nextLabel = $derived(current === 'dark' ? 'Cambiar a tema claro' : 'Cambiar a tema oscuro');
</script>

<button
	type="button"
	class="theme-toggle"
	aria-label={nextLabel}
	title={nextLabel}
	onclick={() => {
		toggleTheme(document.documentElement, media?.matches ?? false);
		update();
	}}
>
	{#if current === 'dark'}
		<Sun size={20} aria-hidden="true" />
	{:else}
		<Moon size={20} aria-hidden="true" />
	{/if}
</button>

<style>
	.theme-toggle {
		display: inline-grid;
		place-items: center;
		flex: 0 0 44px;
		width: 44px;
		height: 44px;
		border-radius: 50%;
		color: var(--muted);
	}
	.theme-toggle:hover {
		color: var(--text);
		background: var(--soft);
	}
</style>
