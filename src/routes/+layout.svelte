<script lang="ts">
	import SettingsMenu from '#lib/components/SettingsMenu.svelte';
	import favicon from '#lib/assets/favicon.svg';
	import '#lib/styles/app.css';
	import type { LayoutProps } from './$types';

	let { children, data }: LayoutProps = $props();
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
</svelte:head>

<div class="shell">
	<header class="app-header">
		<a href="/" class="wordmark" aria-label="Filbase, catálogo"
			><img src={favicon} alt="" />Filbase</a
		>
		<nav class="header-nav" aria-label="Principal">
			{#if data.admin}<a href="/admin/filamentos/nuevo">Nuevo filamento</a><SettingsMenu />
				<form method="POST" action="/admin/logout">
					<button class="text-button">Salir</button>
				</form>{:else}<a href="/admin/login">Administración</a>{/if}
		</nav>
	</header>
	<div class="page-content">{@render children()}</div>
	<footer class="app-footer">
		<span>Filbase · Catálogo de filamentos · v{__APP_VERSION__}</span>
	</footer>
</div>
