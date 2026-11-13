<script lang="ts">
	import { page } from '$app/state';
	import { enhance } from '$app/forms';
	import { ArrowLeft, Info } from '@lucide/svelte';
	import FilamentDetails from '#lib/components/FilamentDetails.svelte';
	import type { PageData } from './$types';
	let { data, form }: { data: PageData; form: import('./$types').ActionData } = $props();
</script>

<svelte:head><title>{data.item.colorName} · {data.item.code} · ControlFil</title></svelte:head>
<main class="detail-page">
	<a class="back-link" href={data.returnTo}><ArrowLeft size={17} />Volver al catálogo</a>
	<h1 class="detail-page-title">Ficha de filamento</h1>
	{#if data.demo}<p class="demo-note">
			<Info size={14} />Datos de demostración · producto ficticio
		</p>{/if}
	{#if data.admin}<div class="admin-actions">
			<a class="primary" href={`/admin/filamentos/${data.item.code}`}>Editar filamento</a>
			<form method="POST" action="?/availability" use:enhance>
				<input type="hidden" name="available" value={String(!data.item.available)} /><button
					>{data.item.available ? 'Marcar no disponible' : 'Marcar disponible'}</button
				>
			</form>
		</div>
		{#if page.url.searchParams.has('saved')}<p class="notice" role="status">
				Filamento guardado.
			</p>{/if}{/if}
	{#if form?.message}<p class="notice" role="status">{form.message}</p>{/if}
	<div class="detail-page-body">
		<div
			class="detail-swatch"
			style:background-color={data.item.hexColor}
			aria-label={`Muestra aproximada ${data.item.hexColor}`}
		></div>
		<div class="full-details"><FilamentDetails item={data.item} full /></div>
	</div>
</main>

<style>
	.full-details :global(.detail-content) {
		padding-top: 0;
	}
	.full-details :global(.detail-swatch) {
		display: none;
	}
</style>
