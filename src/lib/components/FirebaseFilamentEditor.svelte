<script lang="ts">
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import { z } from 'zod';
	import type { FilamentFeedback, FilamentFormValues } from '#lib/catalog/admin.js';
	import { catalogBackHref, withCatalogReturnTo } from '#lib/catalog/navigation.js';
	import { adminError } from '#lib/firebase/admin-feedback.js';
	import { saveFirestoreFilament } from '#lib/firebase/admin-filaments.js';
	import { getFirebaseClient } from '#lib/firebase/client.js';
	import { getPublicCatalog } from '#lib/firebase/public-catalog.js';
	import FilamentForm from './FilamentForm.svelte';

	let { code }: { code?: string } = $props();
	const back = $derived(catalogBackHref(page.url.searchParams.get('returnTo')));
	const detailHref = $derived(code ? withCatalogReturnTo(`/filamentos/${code}`, back) : undefined);
	let form = $state<FilamentFeedback | null>(null);
	let request = $state<ReturnType<typeof load>>();

	async function load(code?: string) {
		const db = getFirebaseClient().db;
		const catalog = await getPublicCatalog(db);
		const item = catalog.items.find((item) => item.code === code) ?? null;
		return {
			item,
			catalogs: catalog.options,
			manufacturerId:
				catalog.options.families.find((family) => family.id === item?.familyId)?.manufacturerId ??
				null
		};
	}

	$effect(() => {
		request = load(code);
	});

	async function save(data: FormData) {
		const fields = [
			'manufacturerId',
			'familyId',
			'materialId',
			'finishId',
			'colorName',
			'hexColor',
			'externalId',
			'printTempMinC',
			'printTempMaxC',
			'dryingTempC',
			'dryingHours',
			'notes'
		] as const;
		const values = Object.fromEntries(
			fields.map((field) => [field, String(data.get(field) ?? '')])
		) as FilamentFormValues;
		try {
			const result = await saveFirestoreFilament(getFirebaseClient().db, values, {
				code,
				confirmDuplicate: data.get('confirmDuplicate') === 'yes' ? form?.confirmation : undefined
			});
			if (result.duplicate) {
				form = {
					duplicate: result.duplicate,
					confirmation: result.confirmation,
					message: 'Ya existe un filamento parecido. Revisa los códigos antes de guardar otro.'
				};
				return;
			}
			if (detailHref) {
				await goto(detailHref, { state: { firebaseNotice: 'filamentSaved' } });
			} else {
				await goto(back, { state: { createdFilamentCode: result.code } });
			}
		} catch (error) {
			form = {
				message: adminError(error, 'No se pudo guardar. Inténtalo de nuevo.'),
				errors:
					error instanceof z.ZodError
						? Object.fromEntries(error.issues.map((issue) => [issue.path[0], issue.message]))
						: {}
			};
		}
	}
</script>

{#await request}
	<main class="detail-page"><p role="status">Cargando formulario…</p></main>
{:then data}
	{#if data && (!code || data.item)}
		<FilamentForm {data} {form} {save} catalogHref={back} {detailHref} />
	{:else if data}
		<main class="detail-page">
			<h1>Filamento no encontrado</h1>
			<a href={back}>Volver al catálogo</a>
		</main>
	{/if}
{:catch}
	<main class="detail-page">
		<p class="form-error" role="alert">No se pudo cargar el formulario.</p>
		<button class="outline-button" onclick={() => (request = load(code))}>Reintentar</button>
	</main>
{/await}
