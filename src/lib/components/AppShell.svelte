<script lang="ts">
	import { Info } from '@lucide/svelte';
	import type { Snippet } from 'svelte';
	import AppInfoDialog from '#lib/components/AppInfoDialog.svelte';
	import ThemeToggle from '#lib/components/ThemeToggle.svelte';
	import favicon from '#lib/assets/favicon.svg';

	let {
		home = '/',
		navigation,
		children
	}: { home?: string; navigation: Snippet; children: Snippet } = $props();
	let infoDialog = $state<HTMLDialogElement>();
	const currentYear = new Date().getFullYear();
</script>

<div class="shell">
	<header class="app-header">
		<a href={home} class="wordmark" aria-label="FILBASE, catálogo">
			<img src={favicon} alt="" />FILBASE
		</a>
		<nav class="header-nav" aria-label="Principal">
			<ThemeToggle />
			{@render navigation()}
		</nav>
	</header>
	<div class="page-content">{@render children()}</div>
	<footer class="app-footer">
		<span>FILBASE • v{__APP_VERSION__} | {currentYear}</span>
		<button
			type="button"
			class="footer-info"
			aria-label="Información de FILBASE"
			title="Información de FILBASE"
			aria-haspopup="dialog"
			onclick={() => infoDialog?.showModal()}
		>
			<Info size={18} aria-hidden="true" />
		</button>
	</footer>
</div>
<AppInfoDialog bind:dialog={infoDialog} />
