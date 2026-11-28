<script lang="ts">
	import { afterNavigate } from '$app/navigation';
	import SavedToast from '#lib/components/SavedToast.svelte';
	import { page } from '$app/state';
	import { onMount } from 'svelte';
	import PublicCatalog from '#lib/components/PublicCatalog.svelte';
	import { getFirebaseClient } from '#lib/firebase/client.js';
	import { getPublicCatalog, searchPublicCatalog } from '#lib/firebase/public-catalog.js';

	import { getAccessContext } from './access-context';

	const access = getAccessContext();
	let request = $state<ReturnType<typeof getPublicCatalog>>();

	function loadCatalog() {
		request = getPublicCatalog(getFirebaseClient().db);
	}

	onMount(loadCatalog);

	let toast = $state('');
	afterNavigate(({ type }) => {
		toast = '';
		if (type !== 'goto') return;
		const { firebaseNotice, createdFilamentCode } = page.state;
		if (createdFilamentCode) toast = `${createdFilamentCode} creado correctamente`;
		else if (firebaseNotice === 'filamentDeleted') toast = 'Filamento eliminado.';
	});
</script>

<svelte:head>
	<meta
		name="description"
		content="Explora filamentos por color, fabricante, material y acabado."
	/>
</svelte:head>

{#if access.status === 'administrator' && toast}<SavedToast message={toast} />{/if}

{#await request}
	{@render loading()}
{:then catalog}
	{#if catalog}
		<PublicCatalog
			data={{
				...searchPublicCatalog(catalog, new URLSearchParams(page.url.search)),
				admin: access.status === 'administrator'
			}}
		/>
	{:else}
		{@render loading()}
	{/if}
{:catch}
	<main id="catalogo" class="catalog-page" aria-labelledby="catalog-title">
		<h1 id="catalog-title" class="sr-only">Catálogo</h1>
		<p class="form-error" role="alert">No se pudo cargar el catálogo.</p>
		<button class="outline-button" onclick={loadCatalog}>Reintentar</button>
	</main>
{/await}

{#snippet loading()}
	<main id="catalogo" class="catalog-page" aria-labelledby="catalog-title">
		<h1 id="catalog-title" class="sr-only">Catálogo</h1>
		<p role="status">Cargando catálogo…</p>
	</main>
{/snippet}
