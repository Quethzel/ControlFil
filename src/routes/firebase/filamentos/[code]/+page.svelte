<script lang="ts">
	import { afterNavigate, goto } from '$app/navigation';
	import { page } from '$app/state';
	import AvailabilitySwitch from '#lib/components/AvailabilitySwitch.svelte';
	import DeleteFilamentDialog from '#lib/components/DeleteFilamentDialog.svelte';
	import FilamentBreadcrumbs from '#lib/components/FilamentBreadcrumbs.svelte';
	import FilamentDetails from '#lib/components/FilamentDetails.svelte';
	import SavedToast from '#lib/components/SavedToast.svelte';
	import { adminError } from '#lib/firebase/admin-feedback.js';
	import {
		deleteFirestoreFilament,
		setFirestoreAvailability
	} from '#lib/firebase/admin-filaments.js';
	import { connectEmulators } from '#lib/firebase/emulators.js';
	import { getPublicFilament } from '#lib/firebase/public-catalog.js';
	import { getAccessContext } from '../../access-context';
	import type { PageProps } from './$types';

	let { params }: PageProps = $props();
	const access = getAccessContext();
	const catalogHref = '/firebase/catalogo';
	const returnTo = $derived(page.url.searchParams.get('returnTo'));
	const back = $derived(returnTo?.startsWith(catalogHref + '?') ? returnTo : catalogHref);
	let request = $state<ReturnType<typeof getPublicFilament>>();
	let toast = $state('');
	let deleteDialog = $state<HTMLDialogElement>();
	let removing = $state(false);
	let deleteError = $state('');

	function loadFilament(code: string) {
		request = getPublicFilament(connectEmulators().db, code);
	}

	$effect(() => loadFilament(params.code));

	afterNavigate(() => {
		toast = '';
		if (!page.url.searchParams.has('saved')) return;
		toast = 'Filamento guardado.';
		const url = new URL(page.url.href);
		url.searchParams.delete('saved');
		void goto(url, { state: page.state, shallow: true, replace: true, reset: false });
	});

	async function changeAvailability(code: string, next: boolean) {
		try {
			await setFirestoreAvailability(connectEmulators().db, code, next);
			if (params.code === code) {
				loadFilament(code);
				toast = next ? 'Filamento disponible.' : 'Filamento no disponible.';
			}
		} catch (error) {
			throw new Error(
				adminError(error, 'No se pudo cambiar la disponibilidad. Inténtalo de nuevo.')
			);
		}
	}

	async function remove(code: string) {
		removing = true;
		deleteError = '';
		try {
			await deleteFirestoreFilament(connectEmulators().db, code);
			deleteDialog?.close();
			const url = new URL(back, page.url.href);
			url.searchParams.set('deleted', '1');
			await goto(url);
		} catch (error) {
			deleteError = adminError(error, 'No se pudo eliminar el filamento. Inténtalo de nuevo.');
		} finally {
			removing = false;
		}
	}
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
			{#if access.status === 'administrator'}
				{#if toast}{#key toast}<SavedToast message={toast} />{/key}{/if}
				<div class="filament-layout">
					<FilamentDetails {item} full>
						{#snippet availability()}
							<AvailabilitySwitch
								available={item.available}
								change={(next) => changeAvailability(item.code, next)}
							/>
						{/snippet}
						{#snippet actions()}
							<div class="detail-actions">
								<a
									class="primary"
									href={`/firebase/admin/filamentos/${item.code}?returnTo=${encodeURIComponent(back)}`}
									>Editar</a
								>
								<button
									type="button"
									class="outline-button delete-button"
									onclick={() => {
										deleteError = '';
										deleteDialog?.showModal();
									}}>Eliminar filamento</button
								>
							</div>
						{/snippet}
					</FilamentDetails>
				</div>
				<DeleteFilamentDialog
					bind:dialog={deleteDialog}
					{item}
					remove={() => remove(item.code)}
					pending={removing}
					message={deleteError}
				/>
			{:else}
				<div class="filament-layout"><FilamentDetails {item} full /></div>
			{/if}
		{:else}
			<h1>Filamento no encontrado</h1>
		{/if}
	{:catch}
		<p class="form-error" role="alert">No se pudo cargar la ficha del filamento.</p>
		<button class="outline-button" onclick={() => loadFilament(params.code)}>Reintentar</button>
	{/await}
</main>

{#snippet loading()}<p role="status">Cargando ficha…</p>{/snippet}

<style>
	.detail-actions {
		display: flex;
		flex-wrap: wrap;
		gap: 10px;
	}
	.delete-button {
		color: var(--danger);
	}
</style>
