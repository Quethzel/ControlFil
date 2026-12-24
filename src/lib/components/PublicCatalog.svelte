<script lang="ts">
	import { afterNavigate, goto } from '$app/navigation';
	import { page } from '$app/state';
	import { onDestroy, onMount, untrack } from 'svelte';
	import {
		Search,
		SlidersHorizontal,
		Pipette,
		GalleryHorizontal,
		LayoutGrid,
		List,
		Plus,
		X,
		ChevronDown,
		ChevronLeft,
		ChevronRight,
		ArrowUpRight
	} from '@lucide/svelte';
	import FilamentCarousel from '#lib/components/FilamentCarousel.svelte';
	import FilamentDetails from '#lib/components/FilamentDetails.svelte';
	import { carouselScopeKey } from '#lib/catalog/carousel-position.js';
	import { withCatalogReturnTo } from '#lib/catalog/navigation.js';
	import {
		resolveCatalogView,
		type CatalogOptions,
		type CatalogPage,
		type CatalogQuery,
		type Filament
	} from '#lib/catalog/search.js';

	let {
		data,
		catalogHref = '/',
		newFilamentHref = '/admin/filamentos/nuevo'
	}: {
		data: CatalogPage & {
			query: CatalogQuery;
			options: CatalogOptions;
			catalogTotal: number;
			admin?: boolean;
		};
		catalogHref?: string;
		newFilamentHref?: string;
	} = $props();
	let filtersOpen = $state(false),
		colorOpen = $state(false),
		searchText = $state(untrack(() => data.query.q)),
		colorText = $state(untrack(() => data.query.colorInput));
	let selected = $state<Filament | null>(null),
		dialog: HTMLDialogElement;
	const mobileMediaQuery = '(max-width: 640px)';
	let isMobile = $state(
		typeof window !== 'undefined' && typeof window.matchMedia === 'function'
			? window.matchMedia(mobileMediaQuery).matches
			: false
	);
	let searchTimer: ReturnType<typeof setTimeout>, colorTimer: ReturnType<typeof setTimeout>;
	onMount(() => {
		if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
		const media = window.matchMedia(mobileMediaQuery);
		const update = () => (isMobile = media.matches);
		update();
		media.addEventListener('change', update);
		return () => media.removeEventListener('change', update);
	});
	onDestroy(() => {
		clearTimeout(searchTimer);
		clearTimeout(colorTimer);
	});
	const activeView = $derived(resolveCatalogView(data.query, isMobile));
	afterNavigate(({ type }) => {
		if (type !== 'goto') {
			searchText = data.query.q;
			colorText = data.query.colorInput;
		}
	});
	$effect(() => {
		if (selected && dialog && !dialog.open) dialog.showModal();
	});
	type FilterKey = 'manufacturer' | 'family' | 'material' | 'finish' | 'available';
	const groups = $derived([
		{
			key: 'manufacturer' as FilterKey,
			label: 'Fabricante',
			options: data.options.manufacturers.map((o) => ({ id: String(o.id), name: o.name }))
		},
		{
			key: 'material' as FilterKey,
			label: 'Material',
			options: data.options.materials.map((o) => ({ id: String(o.id), name: o.name }))
		},
		{
			key: 'family' as FilterKey,
			label: 'Familia',
			options: data.options.families.map((o) => ({ id: String(o.id), name: o.name }))
		},
		{
			key: 'finish' as FilterKey,
			label: 'Acabado',
			options: data.options.finishes.map((o) => ({ id: String(o.id), name: o.name }))
		},
		{
			key: 'available' as FilterKey,
			label: 'Disponibilidad',
			options: [
				{ id: '1', name: 'Disponible' },
				{ id: '0', name: 'No disponible' }
			]
		}
	]);
	const hasFilters = $derived(groups.some((g) => page.url.searchParams.has(g.key)));
	let desiredSearch: string | null = null;
	let navigationId = 0;
	const paramsForChange = () => new URLSearchParams(desiredSearch ?? page.url.search);
	function navigate(params: URLSearchParams, reset = true) {
		if (reset) params.delete('page');
		desiredSearch = params.toString();
		const requestId = ++navigationId;
		return goto(`${catalogHref}?${params}`, { reset: false, replace: true }).finally(() => {
			if (requestId === navigationId) desiredSearch = null;
		});
	}
	function setParam(key: string, value: string, reset = true) {
		const params = paramsForChange();
		if (key === 'color') colorText = value;
		if (key === 'q') searchText = value;
		if (value) params.set(key, value);
		else params.delete(key);
		return navigate(params, reset);
	}
	function textChanged(value: string) {
		clearTimeout(searchTimer);
		searchTimer = setTimeout(() => setParam('q', value), 250);
	}
	function colorChanged(value: string) {
		clearTimeout(colorTimer);
		colorTimer = setTimeout(() => setParam('color', value), 250);
	}
	function toggleFilter(key: FilterKey, value: string) {
		const params = paramsForChange(),
			values = params.getAll(key);
		params.delete(key);
		for (const v of values) if (v !== value) params.append(key, v);
		if (!values.includes(value)) params.append(key, value);
		return navigate(params);
	}
	function clearFilters() {
		const params = paramsForChange();
		groups.forEach((g) => params.delete(g.key));
		return navigate(params);
	}
	function pageLink(number: number) {
		const p = new URLSearchParams(page.url.search);
		p.set('page', String(number));
		return `${catalogHref}?${p}`;
	}
	function closeDetail() {
		dialog.close();
		selected = null;
	}
	const currentCatalog = $derived(page.url.pathname + page.url.search);
	const scopeKey = $derived(carouselScopeKey(page.url.pathname, page.url.search));
	const detailHref = (code: string) =>
		withCatalogReturnTo(`/filamentos/${code}`, currentCatalog, catalogHref);
	const createHref = $derived(withCatalogReturnTo(newFilamentHref, currentCatalog, catalogHref));
</script>

<main id="catalogo" class="catalog-page" aria-labelledby="catalog-title">
	<h1 id="catalog-title" class="sr-only">Catálogo</h1>
	<div class="search-toolbar">
		<button
			class="outline-button search-tool"
			class:active={hasFilters}
			aria-label="Filtros"
			title="Filtros"
			aria-expanded={filtersOpen}
			aria-controls="filtros"
			onclick={() => (filtersOpen = !filtersOpen)}
		>
			<SlidersHorizontal size={20} aria-hidden="true" />
		</button>
		<button
			class="outline-button search-tool"
			class:active={!!data.query.color}
			aria-label="Buscar por color"
			title="Buscar por color"
			aria-expanded={colorOpen}
			aria-controls="buscar-color"
			onclick={() => (colorOpen = !colorOpen)}
		>
			<Pipette size={20} aria-hidden="true" />
		</button>
		<label class="search-field line-field">
			<input
				type="search"
				placeholder=" "
				bind:value={searchText}
				oninput={(e) => textChanged(e.currentTarget.value)}
			/>
			<span class="field-label">Buscar filamentos</span>
			<Search size={20} aria-hidden="true" />
		</label>
	</div>
	<section
		id="filtros"
		class="filter-panel"
		aria-label="Filtros del catálogo"
		hidden={!filtersOpen}
	>
		{#each groups as group}
			<fieldset>
				<legend>{group.label}</legend>
				{#each group.options as option}
					<label>
						<input
							type="checkbox"
							checked={page.url.searchParams.getAll(group.key).includes(option.id)}
							onchange={() => toggleFilter(group.key, option.id)}
						/>
						<span>{option.name}</span>
					</label>
				{:else}
					<p class="muted">Sin valores registrados</p>
				{/each}
			</fieldset>
		{/each}
		{#if hasFilters}
			<button class="filter-clear" onclick={clearFilters}>Limpiar filtros</button>
		{/if}
	</section>
	<section
		id="buscar-color"
		class="color-panel"
		aria-label="Búsqueda cromática"
		hidden={!colorOpen}
	>
		<label for="color-picker">Color de referencia</label><input
			id="color-picker"
			aria-label="Selector de color"
			class="color-picker"
			type="color"
			value={data.query.color || '#A5B9AC'}
			oninput={(e) => {
				colorText = e.currentTarget.value.toUpperCase();
				colorChanged(colorText);
			}}
		/><label class="line-field hex-field"
			><input
				id="hex-input"
				class="hex-input"
				placeholder=" "
				bind:value={colorText}
				oninput={(e) => colorChanged(e.currentTarget.value)}
				maxlength={9}
				aria-invalid={!!data.query.colorError}
				aria-describedby={data.query.colorError ? 'color-error' : undefined}
			/><span class="field-label">Color HEX</span></label
		>{#if data.query.colorInput}<button
				class="icon-button"
				aria-label="Quitar búsqueda por color"
				onclick={() => {
					clearTimeout(colorTimer);
					setParam('color', '');
				}}><X size={18} /></button
			>{/if}{#if data.query.colorError}<p class="color-error" id="color-error" role="alert">
				{data.query.colorError}
			</p>{/if}
	</section>
	{#if hasFilters || data.query.color}<div class="chips" aria-label="Criterios activos">
			{#each groups as group}{#each group.options as option}{#if page.url.searchParams
						.getAll(group.key)
						.includes(option.id)}<button
							class="chip"
							aria-label={`Quitar filtro ${option.name}`}
							onclick={() => toggleFilter(group.key, option.id)}
							>{option.name}<X size={13} /></button
						>{/if}{/each}{/each}{#if data.query.color}<button
					class="chip"
					aria-label="Quitar color"
					onclick={() => setParam('color', '')}
					><span class="chip-swatch" style:background-color={data.query.color}></span>{data.query
						.color}<X size={13} /></button
				>{/if}
		</div>{/if}
	<div class="results-toolbar">
		<div class="results-summary">
			<p class="results-count" role="status">
				{data.total}
				{data.total === 1 ? 'filamento' : 'filamentos'}
			</p>
			<span aria-hidden="true">·</span>
			{#if data.query.color}
				<span class="color-sort" role="status">Similitud de color</span>
			{:else}
				<div class="sort-control">
					<select
						aria-label="Ordenar filamentos"
						value={data.query.sort}
						onchange={(e) => setParam('sort', e.currentTarget.value)}
					>
						<option value="recent">Más recientes</option>
						<option value="name">Nombre de color</option>
						<option value="code">Identificador</option>
					</select>
					<ChevronDown size={14} aria-hidden="true" />
				</div>
			{/if}
		</div>
		<div class="view-controls">
			<div class="view-toggle" role="group" aria-label="Vista del catálogo">
				{#if isMobile}
					<button
						aria-label="Ver carrusel"
						title="Ver carrusel"
						aria-pressed={activeView === 'carousel'}
						onclick={() => setParam('view', 'carousel', false)}
					>
						<GalleryHorizontal size={20} aria-hidden="true" />
					</button>
					<button
						aria-label="Ver cuadrícula"
						title="Ver cuadrícula"
						aria-pressed={activeView === 'grid'}
						onclick={() => setParam('view', 'grid', false)}
					>
						<LayoutGrid size={20} aria-hidden="true" />
					</button>
				{:else}
					<button
						aria-label="Ver cuadrícula"
						title="Ver cuadrícula"
						aria-pressed={activeView === 'grid'}
						onclick={() => setParam('view', 'grid', false)}
					>
						<LayoutGrid size={20} aria-hidden="true" />
					</button>
					<button
						aria-label="Ver tabla"
						title="Ver tabla"
						aria-pressed={activeView === 'table'}
						onclick={() => setParam('view', 'table', false)}
					>
						<List size={20} aria-hidden="true" />
					</button>
				{/if}
			</div>
			{#if data.admin}
				<a
					class="catalog-create"
					href={createHref}
					aria-label="Nuevo filamento"
					title="Nuevo filamento"
				>
					<Plus size={22} aria-hidden="true" />
				</a>
			{/if}
		</div>
	</div>
	{#if !data.items.length}<section class="empty-state">
			{#if data.catalogTotal}<h2>Sin coincidencias</h2>{/if}
			<p>
				{data.catalogTotal
					? 'Prueba con otro texto, color o combinación de filtros.'
					: 'Todavía no hay filamentos registrados en esta instalación.'}
			</p>
			{#if data.catalogTotal}<button
					onclick={() => {
						clearTimeout(searchTimer);
						clearTimeout(colorTimer);
						searchText = '';
						colorText = '';
						desiredSearch = null;
						goto(catalogHref);
					}}>Mostrar todos los filamentos</button
				>{/if}
		</section>
	{:else if activeView === 'carousel'}<FilamentCarousel
			items={data.allItems ?? data.items}
			{scopeKey}
			onSelect={(item) => (selected = item)}
		/>
	{:else if activeView === 'grid'}<section class="filament-grid" aria-label="Filamentos">
			{#each data.items as item (item.code)}<button
					class="filament-card"
					aria-label={`Ver ${item.colorName}, ${item.code}`}
					onclick={() => (selected = item)}
					><span class="swatch" style:background-color={item.hexColor}></span>
					<div class="card-info">
						<p class="mono card-code">{item.code}</p>
						<h2 class="card-name">{item.colorName}</h2>
						<p class="card-brand">{item.manufacturer} · {item.material}</p>
						{#if !item.available}<span class="unavailable">No disponible</span>{/if}
					</div></button
				>{/each}
		</section>
	{:else}<div class="table-wrap">
			<table class="catalog-table">
				<caption class="sr-only">Filamentos del catálogo</caption><thead
					><tr
						><th>Color</th><th>ID</th><th>Fabricante</th><th>Material</th><th>Acabado</th><th
							>Disponibilidad</th
						></tr
					></thead
				><tbody
					>{#each data.items as item (item.code)}<tr
							><td
								><button
									class="table-name"
									aria-label={`Ver ${item.colorName}, ${item.code}`}
									onclick={() => (selected = item)}
									><span class="table-color" style:background-color={item.hexColor}
									></span>{item.colorName}</button
								></td
							><td class="mono">{item.code}</td><td>{item.manufacturer}</td><td>{item.material}</td
							><td>{item.finish}</td><td>{item.available ? 'Disponible' : 'No disponible'}</td></tr
						>{/each}</tbody
				>
			</table>
		</div>{/if}
	{#if data.total && activeView !== 'carousel'}<nav class="pagination" aria-label="Paginación">
			{#if data.page > 1}<a href={pageLink(data.page - 1)}><ChevronLeft size={16} />Anterior</a
				>{/if}<span>Página {data.page} de {data.pages}</span>{#if data.page < data.pages}<a
					href={pageLink(data.page + 1)}>Siguiente<ChevronRight size={16} /></a
				>{/if}
		</nav>{/if}
</main>
<dialog
	bind:this={dialog}
	class="quick-detail"
	aria-label="Vista rápida del filamento"
	onclick={(event) => {
		if (event.target === dialog) closeDetail();
	}}
	onclose={() => (selected = null)}
>
	{#if selected}<div class="quick-detail-panel">
			<div class="detail-topbar">
				<span>Vista rápida</span><button
					class="icon-button"
					aria-label="Cerrar vista rápida"
					onclick={closeDetail}><X size={21} /></button
				>
			</div>
			<FilamentDetails item={selected} /><a
				class="outline-button quick-link"
				href={detailHref(selected.code)}>Ver ficha completa<ArrowUpRight size={17} /></a
			>
		</div>{/if}
</dialog>
