<script lang="ts">
	import { afterNavigate, goto } from '$app/navigation';
	import { Info } from '@lucide/svelte';
	import AvailabilitySwitch from '#lib/components/AvailabilitySwitch.svelte';
	import FilamentBreadcrumbs from '#lib/components/FilamentBreadcrumbs.svelte';
	import FilamentDetails from '#lib/components/FilamentDetails.svelte';
	import SavedToast from '#lib/components/SavedToast.svelte';
	import type { PageData } from './$types';
	let saveCount = $state(0);
	let deleteDialog = $state<HTMLDialogElement>();
	afterNavigate(() => {
		const url = new URL(window.location.href);
		if (!data.admin || !url.searchParams.has('saved')) return;
		saveCount += 1;
		url.searchParams.delete('saved');
		void goto(url, { replace: true, reset: false, shallow: true });
	});
	let { data, form }: { data: PageData; form: import('./$types').ActionData } = $props();
</script>

<svelte:head><title>{data.item.colorName} · {data.item.code} · ControlFil</title></svelte:head>
<main class="detail-page">
	<FilamentBreadcrumbs catalogHref={data.returnTo} code={data.item.code} />
	{#if data.demo}<p class="demo-note">
			<Info size={14} />Datos de demostración · producto ficticio
		</p>{/if}
	{#if data.admin && saveCount}
		{#key saveCount}<SavedToast message="Filamento guardado." />{/key}
	{/if}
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
						<button
							type="button"
							class="outline-button delete-button"
							onclick={() => deleteDialog?.showModal()}
						>
							Eliminar filamento
						</button>
					</div>
				{/snippet}
			</FilamentDetails>
		{:else}
			<FilamentDetails item={data.item} full />
		{/if}
	</div>
	{#if data.admin}
		<dialog
			bind:this={deleteDialog}
			aria-labelledby="delete-title"
			aria-describedby="delete-description"
		>
			<h2 id="delete-title">Eliminar filamento</h2>
			<p id="delete-description">
				Se eliminará definitivamente <strong>{data.item.colorName}</strong> ({data.item.code}).
			</p>
			<div class="delete-actions">
				<form method="dialog"><button class="outline-button">Cancelar</button></form>
				<form method="POST" action={`?/remove&returnTo=${encodeURIComponent(data.returnTo)}`}>
					<input type="hidden" name="confirmCode" value={data.item.code} />
					<button class="outline-button delete-button">Eliminar definitivamente</button>
				</form>
			</div>
		</dialog>
	{/if}
</main>

<style>
	.detail-actions,
	.delete-actions {
		display: flex;
		flex-wrap: wrap;
		gap: 10px;
	}
	dialog {
		width: min(440px, calc(100% - 32px));
		padding: 24px;
		border: 1px solid var(--border);
		border-radius: 4px;
		color: inherit;
	}
	dialog h2 {
		font-size: 22px;
	}
	.delete-button {
		color: #a12720;
	}
</style>
