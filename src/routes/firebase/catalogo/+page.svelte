<script lang="ts">
	import { page } from '$app/state';
	import { onMount } from 'svelte';
	import PublicCatalog from '#lib/components/PublicCatalog.svelte';
	import { connectEmulators } from '#lib/firebase/emulators.js';
	import { getPublicCatalog, searchPublicCatalog } from '#lib/firebase/public-catalog.js';

	let request = $state<ReturnType<typeof getPublicCatalog>>();

	function loadCatalog() {
		request = getPublicCatalog(connectEmulators().db);
	}

	onMount(loadCatalog);
</script>

<svelte:head><title>Catálogo de filamentos · Filbase</title></svelte:head>

{#await request}
	{@render loading()}
{:then catalog}
	{#if catalog}
		<PublicCatalog
			data={searchPublicCatalog(catalog, new URLSearchParams(page.url.search))}
			catalogHref="/firebase/catalogo"
		/>
	{:else}
		{@render loading()}
	{/if}
{:catch}
	<main>
		<section class="catalog-heading"><h1>Catálogo</h1></section>
		<p class="form-error" role="alert">No se pudo cargar el catálogo.</p>
		<button class="outline-button" onclick={loadCatalog}>Reintentar</button>
	</main>
{/await}

{#snippet loading()}
	<main>
		<section class="catalog-heading"><h1>Catálogo</h1></section>
		<p role="status">Cargando catálogo…</p>
	</main>
{/snippet}
