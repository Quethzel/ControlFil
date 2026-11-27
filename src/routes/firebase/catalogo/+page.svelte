<script lang="ts">
	import { afterNavigate } from '$app/navigation';
	import SavedToast from '#lib/components/SavedToast.svelte';
	import { page } from '$app/state';
	import { onMount } from 'svelte';
	import PublicCatalog from '#lib/components/PublicCatalog.svelte';
	import { connectEmulators } from '#lib/firebase/emulators.js';
	import { getPublicCatalog, searchPublicCatalog } from '#lib/firebase/public-catalog.js';

	import { getAccessContext } from '../access-context';

	const access = getAccessContext();
	let request = $state<ReturnType<typeof getPublicCatalog>>();

	function loadCatalog() {
		request = getPublicCatalog(connectEmulators().db);
	}

	onMount(loadCatalog);

	let deleted = $state(false);
	afterNavigate(({ type }) => {
		deleted = type === 'goto' && page.state.firebaseNotice === 'filamentDeleted';
	});
</script>

<svelte:head><title>Catálogo de filamentos · Filbase</title></svelte:head>

{#if access.status === 'administrator' && deleted}<SavedToast message="Filamento eliminado." />{/if}

{#await request}
	{@render loading()}
{:then catalog}
	{#if catalog}
		<PublicCatalog
			data={{
				...searchPublicCatalog(catalog, new URLSearchParams(page.url.search)),
				admin: access.status === 'administrator'
			}}
			catalogHref="/firebase/catalogo"
			newFilamentHref="/firebase/admin/filamentos/nuevo"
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
