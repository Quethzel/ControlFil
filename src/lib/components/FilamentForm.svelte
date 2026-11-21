<script lang="ts">
	import { enhance } from '$app/forms';
	import { beforeNavigate } from '$app/navigation';
	import { onMount, untrack } from 'svelte';
	import CatalogSelect from './CatalogSelect.svelte';
	import type { formLoad } from '#lib/server/filaments/form.js';
	type FormState = {
		message?: string;
		errors?: Record<string, string>;
		duplicate?: string[];
		values?: {
			manufacturerId: string;
			familyId: string;
			materialId: string;
			finishId: string;
			colorName: string;
			hexColor: string;
			externalId: string;
			notes: string;
		};
	};
	let { data, form }: { data: ReturnType<typeof formLoad>; form: FormState | null } = $props();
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
	><title>{data.item ? 'Editar filamento' : 'Nuevo filamento'} · ControlFil</title></svelte:head
>
<main class="admin-page filament-editor">
	<a class="back-link" href={data.item ? `/filamentos/${data.item.code}` : '/'}
		>Volver sin guardar</a
	>
	<h1>{data.item ? `Editar ${data.item.code}` : 'Nuevo filamento'}</h1>
	<p>
		{data.item
			? 'El código y las fechas de creación se conservan.'
			: 'El filamento estará disponible por defecto.'}
	</p>
	<div class="filament-layout">
		<aside class="editor-preview">
			<div
				class="detail-swatch"
				style:background-color={/^#[0-9a-f]{6}$/i.test(hex) ? hex : '#ffffff'}
				role="img"
				aria-label={`Muestra aproximada ${hex.toUpperCase()}`}
			></div>
			{#if data.item}<p class="mono">{data.item.code}</p>{/if}
			<h2>{colorName || 'Tu nuevo filamento'}</h2>
			<p>{hex.toUpperCase()}</p>
			<p class="muted">El color digital es aproximado. La muestra física es la referencia.</p>
		</aside>
		<div>
			<form
				method="POST"
				action="?/save"
				class="admin-form"
				oninput={() => (dirty = true)}
				onchange={() => (dirty = true)}
				use:enhance={() => {
					saving = true;
					return async ({ update }) => {
						await update({ reset: false });
						saving = false;
					};
				}}
			>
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
				<label
					>Nombre comercial del color<input
						name="colorName"
						bind:value={colorName}
						required
						maxlength="200"
						aria-invalid={!!form?.errors?.colorName}
					/>{#if form?.errors?.colorName}<span class="form-error">{form.errors.colorName}</span
						>{/if}</label
				>
				<div class="color-fields">
					<label
						>Color visual<input
							type="color"
							value={/^#[0-9a-f]{6}$/i.test(hex) ? hex : '#A5B9AC'}
							oninput={(e) => (hex = e.currentTarget.value.toUpperCase())}
						/></label
					><label
						>Color HEX<input
							name="hexColor"
							bind:value={hex}
							required
							pattern={'#[0-9a-fA-F]{6}'}
							maxlength="7"
							aria-invalid={!!form?.errors?.hexColor}
						/>{#if form?.errors?.hexColor}<span class="form-error">{form.errors.hexColor}</span
							>{/if}</label
					>
				</div>
				<label
					>Código de color del fabricante <span class="muted">(opcional)</span><input
						name="externalId"
						bind:value={external}
						maxlength="200"
					/></label
				><label
					>Notas <span class="muted">(opcional)</span><textarea
						name="notes"
						bind:value={notes}
						maxlength="10000"
						rows="5"></textarea></label
				>
				{#if data.item}<p class="muted">
						La disponibilidad se cambia desde la ficha completa.
					</p>{/if}<button class="primary" disabled={saving}
					>{saving ? 'Guardando…' : 'Guardar filamento'}</button
				>
			</form>
		</div>
	</div>
</main>
