<script lang="ts">
	import { page } from '$app/state';
	import FilamentBreadcrumbs from '#lib/components/FilamentBreadcrumbs.svelte';
	import FilamentDetails from '#lib/components/FilamentDetails.svelte';
	import { connectEmulators } from '#lib/firebase/emulators.js';
	import { getPublicFilament } from '#lib/firebase/public-catalog.js';
	import type { PageProps } from './$types';

	let { params }: PageProps = $props();
	const catalogHref = '/firebase/catalogo';
	const returnTo = $derived(page.url.searchParams.get('returnTo'));
	const back = $derived(returnTo?.startsWith(catalogHref + '?') ? returnTo : catalogHref);
	let request = $state<ReturnType<typeof getPublicFilament>>();

	function loadFilament(code: string) {
		request = getPublicFilament(connectEmulators().db, code);
	}

	$effect(() => loadFilament(params.code));
</script>

<svelte:head><title>{params.code} · Filbase</title></svelte:head>

<main class="detail-page">
	<FilamentBreadcrumbs catalogHref={back} code={params.code} />
	{#await request}
		{@render loading()}
	{:then item}
		{#if item === undefined}
			{@render loading()}
		{:else if item}
			<div class="filament-layout"><FilamentDetails {item} full /></div>
		{:else}
			<h1>Filamento no encontrado</h1>
		{/if}
	{:catch}
		<p class="form-error" role="alert">No se pudo cargar la ficha del filamento.</p>
		<button class="outline-button" onclick={() => loadFilament(params.code)}>Reintentar</button>
	{/await}
</main>

{#snippet loading()}<p role="status">Cargando ficha…</p>{/snippet}
