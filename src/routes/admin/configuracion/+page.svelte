<script lang="ts">
	import { enhance } from '$app/forms';
	import Breadcrumbs from '#lib/components/Breadcrumbs.svelte';
	import type { PageProps } from './$types';
	let { data, form }: PageProps = $props();
	const sections = [
		{ key: 'manufacturers', label: 'Fabricantes' },
		{ key: 'families', label: 'Familias' },
		{ key: 'materials', label: 'Materiales' },
		{ key: 'finishes', label: 'Acabados' }
	] as const;
	let active = $state('manufacturers');
</script>

<svelte:head><title>Configuración de filamentos · ControlFil</title></svelte:head>
<main class="admin-page">
	<Breadcrumbs
		items={[
			{ label: 'Catálogo', href: '/' },
			{ label: 'Configuración' },
			{ label: 'Configuración de filamentos' }
		]}
	/>
	<h1>Configuración de filamentos</h1>
	<p>
		Organiza los valores que utilizarás al crear filamentos. Renombrarlos actualiza todo el
		catálogo.
	</p>
	{#if form?.message}<p class:form-error={form.error} class="notice" role="status">
			{form.message}
		</p>{/if}
	<div class="admin-tabs" aria-label="Catálogos">
		{#each sections as section}<button
				class:active={active === section.key}
				onclick={() => (active = section.key)}>{section.label}</button
			>{/each}
	</div>
	{#each sections as section}{#if active === section.key}<section class="admin-section">
				<h2>{section.label}</h2>
				<form class="catalog-row" method="POST" action="?/save" use:enhance>
					<input type="hidden" name="kind" value={section.key} /><label
						>Nombre nuevo<input name="name" required maxlength="200" /></label
					>{#if section.key === 'families'}<label
							>Fabricante<select name="manufacturerId" required
								><option value="">Seleccionar</option
								>{#each data.catalogs.manufacturers as m}<option value={m.id}>{m.name}</option
									>{/each}</select
							></label
						>{/if}<button class="primary">Agregar</button>
				</form>
				{#if !data.catalogs[section.key].length}<p class="muted">
						Todavía no hay valores. Agrega el primero arriba.
					</p>{/if}
				{#each data.catalogs[section.key] as item (item.id)}<div class="catalog-entry">
						<form class="catalog-row" method="POST" action="?/save" use:enhance>
							<input type="hidden" name="kind" value={section.key} /><input
								type="hidden"
								name="id"
								value={item.id}
							/><label
								>Nombre<input
									aria-label={`Nombre de ${item.name}`}
									name="name"
									value={item.name}
									required
									maxlength="200"
								/></label
							>{#if section.key === 'families'}<label
									>Fabricante<select name="manufacturerId" required
										>{#each data.catalogs.manufacturers as m}<option
												value={m.id}
												selected={'manufacturerId' in item && item.manufacturerId === m.id}
												>{m.name}</option
											>{/each}</select
									></label
								>{/if}<button>Guardar nombre</button>
						</form>
						<span class="muted"
							>{item.uses} {section.key === 'manufacturers' ? 'familias' : 'filamentos'}</span
						>
						<form
							method="POST"
							action="?/remove"
							use:enhance
							onsubmit={(e) => {
								if (!confirm(`¿Eliminar ${item.name}?`)) e.preventDefault();
							}}
						>
							<input type="hidden" name="kind" value={section.key} /><input
								type="hidden"
								name="id"
								value={item.id}
							/><button
								disabled={item.uses > 0}
								title={item.uses ? 'No se pueden eliminar valores en uso' : ''}>Eliminar</button
							>
						</form>
					</div>{/each}
			</section>{/if}{/each}
	<p class="muted">ControlFil 0.0.1 · Respaldos: pendientes de implementación.</p>
</main>
