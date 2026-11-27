<script lang="ts">
	import { enhance } from '$app/forms';
	import { beforeNavigate } from '$app/navigation';
	import { onMount, untrack } from 'svelte';
	import CatalogSelect from './CatalogSelect.svelte';
	import FilamentBreadcrumbs from './FilamentBreadcrumbs.svelte';
	import FilamentSwatch from './FilamentSwatch.svelte';
	import type {
		CatalogId,
		CatalogReferences,
		FilamentFeedback,
		FilamentFormValues
	} from '#lib/catalog/admin.js';

	let {
		data,
		form,
		catalogHref = '/',
		detailHref,
		save
	}: {
		data: {
			item:
				| (Pick<FilamentFormValues, 'colorName' | 'hexColor'> & {
						code: string;
						familyId: CatalogId;
						materialId: CatalogId;
						finishId: CatalogId;
						externalId?: string | null;
						notes?: string | null;
				  })
				| null
				| undefined;
			manufacturerId: CatalogId | null;
			catalogs: CatalogReferences;
		};
		form: FilamentFeedback | null;
		catalogHref?: string;
		detailHref?: string;
		save?: (values: FormData) => Promise<void>;
	} = $props();
	// Snapshot initial values; enhanced actions preserve the user's edits.
	const initial = untrack(() => ({ data, form }));
	let manufacturer = $state(
		String(initial.form?.values?.manufacturerId || initial.data.manufacturerId || '')
	);
	let family = $state(String(initial.form?.values?.familyId || initial.data.item?.familyId || ''));
	let material = $state(
		String(initial.form?.values?.materialId || initial.data.item?.materialId || '')
	);
	let finish = $state(String(initial.form?.values?.finishId || initial.data.item?.finishId || ''));
	let colorName = $state(initial.form?.values?.colorName ?? initial.data.item?.colorName ?? '');
	let hex = $state(initial.form?.values?.hexColor ?? initial.data.item?.hexColor ?? '#A5B9AC');
	let external = $state(initial.form?.values?.externalId ?? initial.data.item?.externalId ?? '');
	let notes = $state(initial.form?.values?.notes ?? initial.data.item?.notes ?? '');
	let dirty = $state(false),
		saving = $state(false);
	const familyOptions = $derived(
		data.catalogs.families.filter((f) => String(f.manufacturerId) === manufacturer)
	);
	let previousManufacturer = $state(untrack(() => manufacturer));
	const manufacturerName = $derived(
		manufacturer.startsWith('new:')
			? manufacturer.slice(4)
			: data.catalogs.manufacturers.find((m) => String(m.id) === manufacturer)?.name || ''
	);
	$effect(() => {
		if (manufacturer !== previousManufacturer) {
			family = '';
			previousManufacturer = manufacturer;
		}
	});

	beforeNavigate(({ cancel }) => {
		if (dirty && !saving && !confirm('Tienes cambios sin guardar. ¿Quieres descartarlos?'))
			cancel();
	});
	onMount(() => {
		const unload = (e: BeforeUnloadEvent) => {
			if (dirty && !saving) {
				e.preventDefault();
				e.returnValue = '';
			}
		};
		window.addEventListener('beforeunload', unload);
		return () => window.removeEventListener('beforeunload', unload);
	});
</script>

<svelte:head
	><title>{data.item ? 'Editar filamento' : 'Nuevo filamento'} · Filbase</title></svelte:head
>
<main class="detail-page filament-editor">
	<FilamentBreadcrumbs {catalogHref} {detailHref} code={data.item?.code} editing={!!data.item} />
	<h1 class="sr-only">{data.item ? `Editar ${data.item.code}` : 'Nuevo filamento'}</h1>
	<div class="filament-layout">
		<FilamentSwatch {hex} />
		<div>
			<form
				method="POST"
				action="?/save"
				class="admin-form"
				oninput={() => (dirty = true)}
				onchange={() => (dirty = true)}
				use:enhance={({ cancel, formData }) => {
					if (saving) {
						cancel();
						return;
					}
					saving = true;
					if (save) {
						cancel();
						void save(formData).finally(() => (saving = false));
						return;
					}
					return async ({ update }) => {
						try {
							await update({ reset: false });
						} finally {
							saving = false;
						}
					};
				}}
			>
				<div>
					{#if data.item}<p class="mono detail-code">{data.item.code}</p>{/if}
					<label class="line-field"
						><input
							placeholder=" "
							name="colorName"
							bind:value={colorName}
							required
							maxlength="200"
							aria-invalid={!!form?.errors?.colorName}
						/><span class="field-label">Nombre comercial del color</span
						>{#if form?.errors?.colorName}<span class="form-error">{form.errors.colorName}</span
							>{/if}</label
					>
				</div>
				{#if form?.message}<p
						class="notice"
						class:form-error={!!form?.errors || !!form?.duplicate}
						role="alert"
					>
						{form.message}
					</p>{/if}
				{#if form?.duplicate}<p>Posibles duplicados: {form.duplicate.join(', ')}</p>
					<label class="check-label"
						><input type="checkbox" name="confirmDuplicate" value="yes" required />He revisado los
						registros y quiero guardar este filamento.</label
					>{/if}
				<div class="form-grid">
					<CatalogSelect
						label="Fabricante"
						name="manufacturerId"
						options={data.catalogs.manufacturers}
						bind:value={manufacturer}
						error={form?.errors?.manufacturerId}
					/><CatalogSelect
						label="Familia"
						name="familyId"
						options={familyOptions}
						disabled={!manufacturer}
						context={manufacturerName}
						bind:value={family}
						error={form?.errors?.familyId}
					/><CatalogSelect
						label="Material"
						name="materialId"
						options={data.catalogs.materials}
						bind:value={material}
						error={form?.errors?.materialId}
					/><CatalogSelect
						label="Acabado"
						name="finishId"
						options={data.catalogs.finishes}
						bind:value={finish}
						error={form?.errors?.finishId}
					/>
				</div>
				<div class="color-fields">
					<label
						>Color visual<input
							type="color"
							value={/^#[0-9a-f]{6}$/i.test(hex) ? hex : '#A5B9AC'}
							oninput={(e) => (hex = e.currentTarget.value.toUpperCase())}
						/></label
					><label class="line-field"
						><input
							placeholder=" "
							name="hexColor"
							bind:value={hex}
							required
							pattern={'#[0-9a-fA-F]{6}'}
							maxlength="7"
							aria-invalid={!!form?.errors?.hexColor}
						/><span class="field-label">Color HEX</span>{#if form?.errors?.hexColor}<span
								class="form-error">{form.errors.hexColor}</span
							>{/if}</label
					>
				</div>
				<label class="line-field"
					><input placeholder=" " name="externalId" bind:value={external} maxlength="200" /><span
						class="field-label"
						>Código de color del fabricante <span class="field-optional">(opcional)</span></span
					></label
				><label class="line-field"
					><textarea placeholder=" " name="notes" bind:value={notes} maxlength="10000" rows="5"
					></textarea><span class="field-label"
						>Notas <span class="field-optional">(opcional)</span></span
					></label
				>
				<button class="primary" disabled={saving}
					>{saving ? 'Guardando…' : 'Guardar filamento'}</button
				>
			</form>
		</div>
	</div>
</main>
