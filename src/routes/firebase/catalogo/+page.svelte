<script lang="ts">
	import { onMount } from 'svelte';
	import { connectEmulators } from '#lib/firebase/emulators.js';
	import { listPublicFilaments } from '#lib/firebase/public-catalog.js';

	let request = $state<ReturnType<typeof listPublicFilaments>>();

	function loadCatalog() {
		request = listPublicFilaments(connectEmulators().db);
	}

	onMount(loadCatalog);
</script>

<svelte:head><title>Catálogo de filamentos · Filbase</title></svelte:head>

<main>
	<section class="catalog-heading"><h1>Catálogo</h1></section>
	{#await request}
		{@render loading()}
	{:then items}
		{#if !items}
			{@render loading()}
		{:else if !items.length}
			<section class="empty-state">
				<p>Todavía no hay filamentos registrados en esta instalación.</p>
			</section>
		{:else}
			<section class="filament-grid" aria-label="Filamentos">
				{#each items as item (item.code)}
					<a class="filament-card" href={`/firebase/filamentos/${item.code}`}>
						<span class="swatch" style:background-color={item.hexColor}></span>
						<div class="card-info">
							<p class="mono card-code">{item.code}</p>
							<h2 class="card-name">{item.colorName}</h2>
							{#if !item.available}<span class="unavailable">No disponible</span>{/if}
						</div>
					</a>
				{/each}
			</section>
		{/if}
	{:catch}
		<p class="form-error" role="alert">No se pudo cargar el catálogo.</p>
		<button class="outline-button" onclick={loadCatalog}>Reintentar</button>
	{/await}
</main>

{#snippet loading()}<p role="status">Cargando catálogo…</p>{/snippet}

<style>
	.filament-card {
		text-decoration: none;
	}
</style>
