<script lang="ts">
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
						printTempMinC?: number | null;
						printTempMaxC?: number | null;
						dryingTempC?: number | null;
						dryingHours?: number | null;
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
		save: (values: FormData) => Promise<void>;
	} = $props();
	const initial = untrack(() => data);
	let manufacturer = $state(String(initial.manufacturerId ?? ''));
	let family = $state(String(initial.item?.familyId ?? ''));
	let material = $state(String(initial.item?.materialId ?? ''));
	let finish = $state(String(initial.item?.finishId ?? ''));
	let colorName = $state(initial.item?.colorName ?? '');
	let hex = $state(initial.item?.hexColor ?? '#A5B9AC');
	let external = $state(initial.item?.externalId ?? '');
	let printTempMinC = $state(
		initial.item?.printTempMinC != null ? String(initial.item.printTempMinC) : ''
	);
	let printTempMaxC = $state(
		initial.item?.printTempMaxC != null ? String(initial.item.printTempMaxC) : ''
	);
	let dryingTempC = $state(
		initial.item?.dryingTempC != null ? String(initial.item.dryingTempC) : ''
	);
	let dryingHours = $state(
		initial.item?.dryingHours != null ? String(initial.item.dryingHours) : ''
	);
	let notes = $state(initial.item?.notes ?? '');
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

<main class="detail-page filament-editor">
	<FilamentBreadcrumbs {catalogHref} {detailHref} code={data.item?.code} editing={!!data.item} />
	<h1 class="sr-only">{data.item ? `Editar ${data.item.code}` : 'Nuevo filamento'}</h1>
	<div class="filament-layout">
		<FilamentSwatch {hex} />
		<div>
			<form
				class="admin-form"
				oninput={() => (dirty = true)}
				onchange={() => (dirty = true)}
				onsubmit={async (event) => {
					event.preventDefault();
					if (saving) return;
					saving = true;
					try {
						await save(new FormData(event.currentTarget));
					} finally {
						saving = false;
					}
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
					{#key form.duplicate}
						<label class="check-label"
							><input type="checkbox" name="confirmDuplicate" value="yes" />He revisado los
							registros y quiero guardar este filamento.</label
						>
					{/key}
				{/if}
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
						>Código del fabricante <span class="field-optional">(opcional)</span></span
					></label
				>
				<fieldset class="thermal-group">
					<legend>Temperatura de impresión <span class="field-optional">(opcional)</span></legend>
					<div class="form-grid">
						<label class="line-field"
							><input
								placeholder=" "
								name="printTempMinC"
								type="text"
								inputmode="numeric"
								autocomplete="off"
								maxlength="3"
								bind:value={printTempMinC}
								aria-invalid={!!form?.errors?.printTempMinC}
							/><span class="field-label">Mínima (°C)</span>{#if form?.errors?.printTempMinC}<span
									class="form-error">{form.errors.printTempMinC}</span
								>{/if}</label
						><label class="line-field"
							><input
								placeholder=" "
								name="printTempMaxC"
								type="text"
								inputmode="numeric"
								autocomplete="off"
								maxlength="3"
								bind:value={printTempMaxC}
								aria-invalid={!!form?.errors?.printTempMaxC}
							/><span class="field-label">Máxima (°C)</span>{#if form?.errors?.printTempMaxC}<span
									class="form-error">{form.errors.printTempMaxC}</span
								>{/if}</label
						>
					</div>
				</fieldset>
				<fieldset class="thermal-group">
					<legend>Condiciones de secado <span class="field-optional">(opcional)</span></legend>
					<div class="form-grid">
						<label class="line-field"
							><input
								placeholder=" "
								name="dryingTempC"
								type="text"
								inputmode="numeric"
								autocomplete="off"
								maxlength="3"
								bind:value={dryingTempC}
								aria-invalid={!!form?.errors?.dryingTempC}
							/><span class="field-label">Temperatura (°C)</span
							>{#if form?.errors?.dryingTempC}<span class="form-error"
									>{form.errors.dryingTempC}</span
								>{/if}</label
						><label class="line-field"
							><input
								placeholder=" "
								name="dryingHours"
								type="text"
								inputmode="numeric"
								autocomplete="off"
								maxlength="2"
								bind:value={dryingHours}
								aria-invalid={!!form?.errors?.dryingHours}
							/><span class="field-label">Duración (h)</span>{#if form?.errors?.dryingHours}<span
									class="form-error">{form.errors.dryingHours}</span
								>{/if}</label
						>
					</div>
				</fieldset>
				<label class="line-field"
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
