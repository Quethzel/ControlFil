<script lang="ts">
	import { ArrowLeft, Info } from '@lucide/svelte';
	import FilamentDetails from '#lib/components/FilamentDetails.svelte';
	import type { PageData } from './$types';
	let { data }: { data: PageData } = $props();
</script>

<svelte:head><title>{data.item.colorName} · {data.item.code} · ControlFil</title></svelte:head>
<main class="detail-page">
	<a class="back-link" href={data.returnTo}><ArrowLeft size={17} />Volver al catálogo</a>
	<h1 class="detail-page-title">Ficha de filamento</h1>
	{#if data.demo}<p class="demo-note">
			<Info size={14} />Datos de demostración · producto ficticio
		</p>{/if}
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
