<script lang="ts">
	import type { Snippet } from 'svelte';
	import favicon from '#lib/assets/favicon.svg';

	let {
		home = '/',
		navigation,
		children
	}: { home?: string; navigation: Snippet; children: Snippet } = $props();
</script>

<div class="shell">
	<header class="app-header">
		<a href={home} class="wordmark" aria-label="FILBASE, catálogo">
			<img src={favicon} alt="" />FILBASE
		</a>
		<nav class="header-nav" aria-label="Principal">
			{@render navigation()}
		</nav>
	</header>
	<div class="page-content">{@render children()}</div>
	<footer class="app-footer">
		<span>Filbase · Catálogo de filamentos · v{__APP_VERSION__}</span>
	</footer>
</div>
