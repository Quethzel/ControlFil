<script lang="ts">
	import { onMount } from 'svelte';
	import type { CatalogKind, ManagedCatalogs } from '#lib/catalog/admin.js';
	import CatalogSettings from '#lib/components/CatalogSettings.svelte';
	import ThemeSetting from '#lib/components/ThemeSetting.svelte';
	import {
		catalogKind,
		deleteFirestoreCatalog,
		saveFirestoreCatalog
	} from '#lib/firebase/admin-catalogs.js';
	import { adminError } from '#lib/firebase/admin-feedback.js';
	import { getFirebaseClient } from '#lib/firebase/client.js';
	import { getPublicCatalog } from '#lib/firebase/public-catalog.js';

	let request = $state<Promise<ManagedCatalogs>>();
	let catalogs = $state<ManagedCatalogs>();
	const savedMessages: Record<CatalogKind, string> = {
		manufacturers: 'Fabricante guardado.',
		families: 'Familia guardada.',
		materials: 'Material guardado.',
		finishes: 'Acabado guardado.'
	};

	async function loadCatalogs() {
		const { options, items } = await getPublicCatalog(getFirebaseClient().db);
		function count(ids: string[]) {
			const counts = new Map<string, number>();
			for (const id of ids) counts.set(id, (counts.get(id) ?? 0) + 1);
			return counts;
		}
		function withUses<T extends { id: string }>(entries: T[], ids: string[]) {
			const counts = count(ids);
			return entries.map((entry) => ({ ...entry, uses: counts.get(entry.id) ?? 0 }));
		}
		return {
			manufacturers: withUses(
				options.manufacturers,
				options.families.map((item) => item.manufacturerId)
			),
			families: withUses(
				options.families,
				items.map((item) => item.familyId)
			),
			materials: withUses(
				options.materials,
				items.map((item) => item.materialId)
			),
			finishes: withUses(
				options.finishes,
				items.map((item) => item.finishId)
			)
		};
	}

	function load() {
		request = loadCatalogs().then((value) => (catalogs = value));
	}

	onMount(load);

	async function mutate(form: FormData, remove: boolean) {
		const db = getFirebaseClient().db;
		let message: string;
		try {
			const kind = catalogKind.parse(form.get('kind'));
			if (remove) {
				await deleteFirestoreCatalog(db, kind, String(form.get('id') ?? ''));
				message = 'Valor eliminado.';
			} else {
				await saveFirestoreCatalog(db, kind, {
					id: String(form.get('id') || '') || undefined,
					name: String(form.get('name') ?? ''),
					manufacturerId: String(form.get('manufacturerId') ?? '')
				});
				message = savedMessages[kind];
			}
		} catch (error) {
			return {
				error: true,
				message: adminError(error, 'No se pudo completar la acción. Inténtalo de nuevo.')
			};
		}
		try {
			catalogs = await loadCatalogs();
		} catch {
			catalogs = undefined;
			load();
		}
		return { message };
	}
</script>

{#if catalogs}
	<CatalogSettings {catalogs} {mutate}>
		<ThemeSetting />
	</CatalogSettings>
{:else}
	<main class="admin-page">
		<h1>Configuración de filamentos</h1>
		{#await request}
			<p role="status">Cargando catálogos…</p>
		{:then}
			<p role="status">Cargando catálogos…</p>
		{:catch}
			<p class="form-error" role="alert">No se pudieron cargar los catálogos.</p>
			<button class="outline-button" onclick={load}>Reintentar</button>
		{/await}
	</main>
{/if}
