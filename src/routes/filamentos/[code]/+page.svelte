<script lang="ts">
	import { afterNavigate, goto } from '$app/navigation';
	import { X } from '@lucide/svelte';
	import { Info } from '@lucide/svelte';
	import AvailabilitySwitch from '#lib/components/AvailabilitySwitch.svelte';
	import FilamentBreadcrumbs from '#lib/components/FilamentBreadcrumbs.svelte';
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
	<FilamentBreadcrumbs catalogHref={data.returnTo} code={data.item.code} />
	{#if data.demo}<p class="demo-note">
			<Info size={14} />Datos de demostración · producto ficticio
		</p>{/if}
	{#if data.admin}
		{#if savedVisible}<div class="saved-toast" role="status">
				<span>Filamento guardado.</span><button
					type="button"
					aria-label="Cerrar confirmación"
					onclick={() => (savedVisible = false)}><X size={17} /></button
				>
			</div>{/if}{/if}
	{#if form?.message && !form.success}<p class="notice" role="status">{form.message}</p>{/if}
	<div class="filament-layout">
		{#if data.admin}
			<FilamentDetails item={data.item} full>
				{#snippet availability()}
					<AvailabilitySwitch available={data.item.available} />
				{/snippet}
				{#snippet actions()}
					<div class="detail-actions">
						<a class="primary" href={`/admin/filamentos/${data.item.code}`}>Editar</a>
					</div>
				{/snippet}
			</FilamentDetails>
		{:else}
			<FilamentDetails item={data.item} full />
		{/if}
	</div>
</main>
