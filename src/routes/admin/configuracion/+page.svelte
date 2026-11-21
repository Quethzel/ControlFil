<script lang="ts">
	import { enhance } from '$app/forms';
	import { tick } from 'svelte';
	import Breadcrumbs from '#lib/components/Breadcrumbs.svelte';
	import SavedToast from '#lib/components/SavedToast.svelte';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	const sections = [
		{ key: 'manufacturers', label: 'Fabricantes', name: 'Fabricante', add: 'Nuevo fabricante' },
		{ key: 'families', label: 'Familias', name: 'Familia', add: 'Nueva familia' },
		{ key: 'materials', label: 'Materiales', name: 'Material', add: 'Nuevo material' },
		{ key: 'finishes', label: 'Acabados', name: 'Acabado', add: 'Nuevo acabado' }
	] as const;
	let activeIndex = $state(0);
	const section = $derived(sections[activeIndex]);
	const families = $derived(section.key === 'families');
	const relations = $derived(section.key === 'manufacturers' ? 'Familias' : 'Filamentos');
	const manufacturers = $derived(
		new Map(data.catalogs.manufacturers.map(({ id, name }) => [id, name]))
	);
	let editing = $state<number | null>(null);
	let pending = $state(false);
	let feedback = $state<PageProps['form']>();
	let networkError = $state(false);

	function selectTab(index: number) {
		activeIndex = index;
		editing = null;
		feedback = null;
		networkError = false;
	}

	function onTabKey(event: KeyboardEvent, index: number) {
		const count = sections.length;
		const next = {
			ArrowLeft: (index + count - 1) % count,
			ArrowRight: (index + 1) % count,
			Home: 0,
			End: count - 1
		}[event.key];
		if (next === undefined || pending) return;
		event.preventDefault();
		selectTab(next);
		document.getElementById(`tab-${sections[next].key}`)?.focus();
	}

	async function editRow(id: number, edit: boolean) {
		editing = edit ? id : null;
		await tick();
		document.getElementById(edit ? `name-${id}` : `edit-${id}`)?.focus();
	}

	const submit: NonNullable<Parameters<typeof enhance>[1]> = ({ cancel, formElement }) => {
		const deleteName = formElement.dataset.deleteName;
		if (pending || (deleteName && !confirm(`¿Eliminar ${deleteName}?`))) {
			cancel();
			return;
		}
		// The form has a field named "id", which can shadow its DOM id property.
		const formId = formElement.getAttribute('id');
		const editedId = formId === 'catalog-edit' ? editing : null;
		pending = true;
		feedback = null;
		networkError = false;
		return async ({ result, update }) => {
			try {
				if (result.type === 'error') {
					networkError = true;
					return;
				}
				await update({ reset: result.type === 'success' && formId === 'catalog-new' });
				feedback = form;
				pending = false;
				if (result.type === 'success' && editedId !== null) await editRow(editedId, false);
			} finally {
				pending = false;
			}
		};
	};
</script>

{#snippet manufacturerField(formId: string, id: string, selected?: number, floating = false)}
	<label class="field" class:floating for={id}>
		<select {id} form={formId} name="manufacturerId" required>
			<option value="" selected={selected === undefined}>Seleccionar fabricante</option>
			{#each data.catalogs.manufacturers as manufacturer (manufacturer.id)}
				<option value={manufacturer.id} selected={selected === manufacturer.id}
					>{manufacturer.name}</option
				>
			{/each}
		</select>
		<span class:sr-only={!floating}>Fabricante</span>
	</label>
{/snippet}

<svelte:head><title>Configuración de filamentos · ControlFil</title></svelte:head>
<main class="admin-page">
	<Breadcrumbs
		items={[
			{ label: 'Catálogo', href: '/' },
			{ label: 'Configuración' },
			{ label: 'Configuración de filamentos' }
		]}
	/>
	<h1 class="sr-only">Configuración de filamentos</h1>
	<div class="segments" role="tablist" aria-label="Catálogos">
		{#each sections as tab, index (tab.key)}
			<button
				type="button"
				role="tab"
				id={`tab-${tab.key}`}
				aria-controls="catalog-panel"
				aria-selected={activeIndex === index}
				tabindex={activeIndex === index ? 0 : -1}
				aria-disabled={pending}
				onclick={() => {
					if (!pending) selectTab(index);
				}}
				onkeydown={(event) => onTabKey(event, index)}>{tab.label}</button
			>
		{/each}
	</div>
	<p class="color-note catalog-help">
		Organiza los valores que utilizarás al crear filamentos. Renombrarlos actualiza todo el
		catálogo.
	</p>

	{#if feedback?.message && !feedback.error}
		{#key feedback}<SavedToast message={feedback.message} />{/key}
	{/if}
	<div id="catalog-panel" role="tabpanel" aria-labelledby={`tab-${section.key}`}>
		{#if networkError || feedback?.error || (feedback === undefined && form?.error && !pending)}
			<p class="form-error notice" role="alert">
				{networkError
					? 'No se pudo completar la acción. Inténtalo de nuevo.'
					: (feedback ?? form)?.message}
			</p>
		{/if}
		{#key section.key}
			<!-- svelte-ignore a11y_no_redundant_roles (Preserve table semantics when rows stack on mobile) -->
			<table role="table" class="catalog-table settings-grid">
				<!-- svelte-ignore a11y_no_redundant_roles (Preserve table semantics when rows stack on mobile) -->
				<thead role="rowgroup"
					><!-- svelte-ignore a11y_no_redundant_roles (Preserve table semantics when rows stack on mobile) -->
					<tr role="row">
						<th role="columnheader" scope="col">{section.name}</th>
						{#if families}<th role="columnheader" scope="col">Fabricante</th>{/if}
						<th role="columnheader" scope="col">{relations}</th>
						<th role="columnheader" scope="col">Acciones</th>
					</tr></thead
				>
				<!-- svelte-ignore a11y_no_redundant_roles (Preserve table semantics when rows stack on mobile) -->
				<tbody role="rowgroup">
					<!-- svelte-ignore a11y_no_redundant_roles (Preserve table semantics when rows stack on mobile) -->
					<tr role="row">
						<td role="cell"
							><label class="field" class:floating={families} for="new-name">
								<input
									id="new-name"
									name="name"
									form="catalog-new"
									maxlength="200"
									placeholder={families ? ' ' : undefined}
									required
								/>
								<span>{section.add}</span>
							</label></td
						>
						{#if families}<td role="cell"
								>{@render manufacturerField('catalog-new', 'new-manufacturer', undefined, true)}</td
							>{/if}
						<td role="cell" class="count">—</td>
						<td role="cell" class="actions"
							><form id="catalog-new" method="POST" action="?/save" use:enhance={submit}>
								<input type="hidden" name="kind" value={section.key} />
								<button class="primary" disabled={pending}>Agregar</button>
							</form></td
						>
					</tr>
					{#each data.catalogs[section.key] as item (item.id)}
						{@const manufacturerId = 'manufacturerId' in item ? item.manufacturerId : undefined}
						<!-- svelte-ignore a11y_no_redundant_roles (Preserve table semantics when rows stack on mobile) -->
						<tr role="row">
							<td role="cell">
								{#if editing === item.id}
									<input
										id={`name-${item.id}`}
										aria-label={`Nombre de ${item.name}`}
										name="name"
										form="catalog-edit"
										value={item.name}
										maxlength="200"
										required
									/>
								{:else}<span class="table-name">{item.name}</span>{/if}
							</td>
							{#if families}
								<td role="cell">
									{#if editing === item.id}
										{@render manufacturerField(
											'catalog-edit',
											`manufacturer-${item.id}`,
											manufacturerId
										)}
									{:else}{manufacturerId === undefined
											? '—'
											: manufacturers.get(manufacturerId)}{/if}
								</td>
							{/if}
							<td role="cell" class="count"
								><span class="mobile-count">{relations} </span>{item.uses}</td
							>
							<td role="cell" class="actions">
								{#if editing === item.id}
									<form id="catalog-edit" method="POST" action="?/save" use:enhance={submit}>
										<input type="hidden" name="kind" value={section.key} />
										<input type="hidden" name="id" value={item.id} />
										<button class="primary" disabled={pending}>Guardar</button>
										<button
											type="button"
											class="outline-button"
											disabled={pending}
											onclick={() => editRow(item.id, false)}>Cancelar</button
										>
									</form>
								{:else}
									<button
										id={`edit-${item.id}`}
										class="outline-button"
										type="button"
										disabled={pending || editing !== null}
										onclick={() => editRow(item.id, true)}>Editar</button
									>
									<form
										method="POST"
										action="?/remove"
										use:enhance={submit}
										data-delete-name={item.name}
									>
										<input type="hidden" name="kind" value={section.key} />
										<input type="hidden" name="id" value={item.id} />
										<button
											class="outline-button"
											disabled={pending || item.uses > 0}
											title={item.uses ? 'No se pueden eliminar valores en uso' : undefined}
											>Eliminar</button
										>
									</form>
								{/if}
							</td>
						</tr>
					{:else}
						<!-- svelte-ignore a11y_no_redundant_roles (Preserve table semantics when rows stack on mobile) -->
						<tr role="row"
							><td role="cell" colspan={families ? 4 : 3} class="muted">Todavía no hay valores.</td
							></tr
						>
					{/each}
				</tbody>
			</table>
		{/key}
	</div>
</main>

<style>
	.segments {
		display: inline-grid;
		grid-template-columns: repeat(4, minmax(0, 1fr));
		gap: 3px;
		padding: 4px;
		margin: 0;
		background: var(--soft);
		border: 1px solid var(--border);
		border-radius: 8px;
		max-width: 100%;
	}
	.segments button {
		padding: 9px 12px;
		border: 1px solid transparent;
		border-radius: 5px;
		background: transparent;
		color: inherit;
		font: inherit;
		font-size: 13px;
		cursor: pointer;
	}
	.segments [aria-selected='true'] {
		background: #202323;
		color: white;
	}
	.admin-page > .catalog-help {
		color: var(--muted);
		margin-bottom: 18px;
	}
	.settings-grid {
		min-width: 0;
	}
	.settings-grid td {
		overflow-wrap: anywhere;
	}
	.count {
		font-variant-numeric: tabular-nums;
	}
	.actions {
		width: 1%;
		white-space: nowrap;
	}
	.actions form {
		display: inline-flex;
		gap: 6px;
	}
	.field {
		display: grid;
		gap: 6px;
		font-size: 13px;
	}
	.catalog-table input:not([type='hidden']),
	.catalog-table select {
		width: 100%;
		min-width: 0;
		padding: 9px 10px;
		border: 1px solid var(--border);
		border-radius: 4px;
		background: white;
		font: inherit;
	}
	.field:not(.floating) span {
		grid-row: 1;
	}
	.floating {
		position: relative;
	}
	.catalog-table .floating input:not([type='hidden']),
	.catalog-table .floating select {
		min-height: 48px;
		padding-top: 19px;
		padding-bottom: 5px;
	}
	.floating select:invalid {
		color: transparent;
	}
	.floating option {
		color: var(--ink, #202323);
	}
	.floating span {
		position: absolute;
		inset: 50% auto auto 11px;
		transform: translateY(-50%);
		color: var(--muted);
		pointer-events: none;
	}
	.floating :is(input:focus, input:not(:placeholder-shown), select:focus, select:valid) + span {
		inset-block-start: 5px;
		transform: none;
		font-size: 11px;
	}
	.mobile-count {
		display: none;
	}
	@media (max-width: 640px) {
		.segments {
			display: grid;
		}
		.segments button {
			padding-inline: 2px;
			font-size: 12px;
		}
		.catalog-table,
		tbody {
			display: block;
		}
		thead {
			position: absolute;
			width: 1px;
			height: 1px;
			overflow: hidden;
			clip-path: inset(50%);
		}
		tr {
			display: grid;
			gap: 8px;
			padding: 12px 0;
			border-bottom: 1px solid var(--border);
		}
		.settings-grid td {
			padding: 0;
			border: 0;
		}
		.actions {
			width: auto;
		}
		.mobile-count {
			display: inline;
			color: var(--muted);
		}
	}
</style>
