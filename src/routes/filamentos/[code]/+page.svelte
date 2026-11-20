<script lang="ts">
	import { afterNavigate, goto } from '$app/navigation';
	import { X } from '@lucide/svelte';
	import { ArrowLeft, Info } from '@lucide/svelte';
	import AvailabilitySwitch from '#lib/components/AvailabilitySwitch.svelte';
	import FilamentDetails from '#lib/components/FilamentDetails.svelte';
	import type { PageData } from './$types';
	let savedVisible = $state(false);
	afterNavigate(() => {
		const url = new URL(window.location.href);
		if (!data.admin || !url.searchParams.has('saved')) return;
		savedVisible = true;
		url.searchParams.delete('saved');
		void goto(url, { replace: true, reset: false, shallow: true });
	});
	$effect(() => {
		if (!savedVisible) return;
		const timer = setTimeout(() => (savedVisible = false), 4000);
		return () => clearTimeout(timer);
	});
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
			<AvailabilitySwitch available={data.item.available} />
			<a class="primary" href={`/admin/filamentos/${data.item.code}`}>Editar filamento</a>
		</div>
		{#if savedVisible}<div class="saved-toast" role="status">
				<span>Filamento guardado.</span><button
					type="button"
					aria-label="Cerrar confirmación"
					onclick={() => (savedVisible = false)}><X size={17} /></button
				>
			</div>{/if}{/if}
	{#if form?.message && !form.success}<p class="notice" role="status">{form.message}</p>{/if}
	<div class="detail-page-body">
		<div
			class="detail-swatch"
			style:background-color={data.item.hexColor}
			aria-label={`Muestra aproximada ${data.item.hexColor}`}
		></div>
		<div class="full-details">
			<FilamentDetails item={data.item} full showAvailability={!data.admin} />
		</div>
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
