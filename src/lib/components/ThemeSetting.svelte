<script lang="ts">
	import { onMount } from 'svelte';
	import { readThemePreference, setThemePreference, type ThemePreference } from '#lib/theme.js';

	let preference = $state<ThemePreference>();

	onMount(() => {
		preference = readThemePreference(document.documentElement);
	});
</script>

<section class="account-setting" aria-labelledby="appearance">
	<div class="account-row">
		<h2 id="appearance"><label for="theme">Apariencia</label></h2>
		<div class="theme-setting">
			<select
				id="theme"
				value={preference ?? 'auto'}
				disabled={preference === undefined}
				aria-describedby="theme-help"
				onchange={({ currentTarget }) => {
					const value = currentTarget.value as ThemePreference;
					setThemePreference(document.documentElement, value);
					preference = value;
				}}
			>
				<option value="auto">Automático (sistema)</option>
				<option value="light">Claro</option>
				<option value="dark">Oscuro</option>
			</select>
			<p id="theme-help" class="muted">La preferencia se aplica en este navegador.</p>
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
	.theme-setting select {
		max-width: 100%;
		min-height: 44px;
		padding: 6px 10px;
		border: 1px solid var(--control-border);
		border-radius: 4px;
		background: var(--surface);
		color: var(--text);
	}
	.theme-setting p {
		margin: 6px 0 0;
	}
	@media (max-width: 640px) {
		.account-row {
			grid-template-columns: minmax(0, 1fr);
		}
	}
</style>
