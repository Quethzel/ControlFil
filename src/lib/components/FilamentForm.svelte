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
			manufacturerId: number;
			familyId: number;
			materialId: number;
			finishId: number;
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
		saving = $state(false),
		inlineOpen = $state(false),
		inlineKind = $state('manufacturers');
	const familyOptions = $derived(
		data.catalogs.families.filter((f) => String(f.manufacturerId) === manufacturer)
	);
	$effect(() => {
		if (family && !familyOptions.some((f) => String(f.id) === family)) family = '';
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
<main class="admin-page">
	<a class="back-link" href={data.item ? `/filamentos/${data.item.code}` : '/'}
		>Volver sin guardar</a
	>
	<h1>{data.item ? `Editar ${data.item.code}` : 'Nuevo filamento'}</h1>
	<p>
		{data.item
			? 'El código y las fechas de creación se conservan.'
			: 'El código FIL se asignará al guardar. El filamento estará disponible por defecto.'}
	</p>
	<div class="filament-editor">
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
				<button type="button" class="text-button" onclick={() => (inlineOpen = !inlineOpen)}
					>+ Crear un valor de catálogo</button
				>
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
					>ID externo <span class="muted">(opcional)</span><input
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
			{#if inlineOpen}<section class="inline-catalog">
					<h2>Crear valor sin salir</h2>
					<form
						method="POST"
						action="?/catalog"
						class="admin-form"
						use:enhance={() =>
							async ({ result, update }) => {
								await update({ reset: false });
								if (result.type === 'success') {
									const r = result.data?.inline as
										{ kind: string; item?: { id: number } } | undefined;
									if (r?.item) {
										const id = String(r.item.id);
										if (r.kind === 'manufacturers') {
											manufacturer = id;
											family = '';
										}
										if (r.kind === 'families') family = id;
										if (r.kind === 'materials') material = id;
										if (r.kind === 'finishes') finish = id;
										dirty = true;
										inlineOpen = false;
									}
								}
							}}
					>
						<label
							>Catálogo<select name="kind" aria-label="Catálogo" bind:value={inlineKind}
								><option value="manufacturers">Fabricante</option><option value="families"
									>Familia</option
								><option value="materials">Material</option><option value="finishes">Acabado</option
								></select
							></label
						>{#if inlineKind === 'families'}<input
								type="hidden"
								name="manufacturerId"
								value={manufacturer}
							/>
							<p>Se creará para el fabricante seleccionado arriba.</p>{/if}<label
							>Nombre<input name="name" required maxlength="200" /></label
						><button class="primary">Crear valor</button>
					</form>
				</section>{/if}
		</div>
		<aside class="editor-preview">
			<div
				class="preview-swatch"
				style:background-color={/^#[0-9a-f]{6}$/i.test(hex) ? hex : '#ffffff'}
			></div>
			<p class="mono">{data.item?.code || 'FIL · automático'}</p>
			<h2>{colorName || 'Tu nuevo filamento'}</h2>
			<p>{hex.toUpperCase()}</p>
			<p class="muted">El color digital es aproximado. La muestra física es la referencia.</p>
		</aside>
	</div>
</main>
