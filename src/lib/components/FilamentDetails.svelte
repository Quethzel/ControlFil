<script lang="ts">
	import { page } from '$app/state';
	import { Thermometer, Wind } from '@lucide/svelte';
	import { filamentDetailUrl } from '#lib/catalog/navigation.js';
	import { formatDryingConditions, formatPrintTemp } from '#lib/schemas/filament.js';
	import CopyButton from './CopyButton.svelte';
	import FilamentColorNote from './FilamentColorNote.svelte';
	import FilamentSwatch from './FilamentSwatch.svelte';
	import { onMount, type Snippet } from 'svelte';
	import type { Filament } from '#lib/catalog/search.js';
	let {
		item,
		full = false,
		availability,
		actions
	}: { item: Filament; full?: boolean; availability?: Snippet; actions?: Snippet } = $props();
	let timeZone = $state('UTC');
	onMount(() => {
		timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
	});
	const date = (value: number) =>
		new Intl.DateTimeFormat('es-MX', { dateStyle: 'medium', timeStyle: 'short', timeZone }).format(
			value
		);
	const shareUrl = $derived(filamentDetailUrl(item.code, page.url.origin));
	const subtitle = $derived(
		full
			? `${item.manufacturer} · ${item.family}`
			: `${item.manufacturer} · ${item.family} · ${item.externalId?.trim() || 'NA'}`
	);
	const printTemp = $derived(formatPrintTemp(item.printTempMinC, item.printTempMaxC));
	const dryingConditions = $derived(formatDryingConditions(item.dryingTempC, item.dryingHours));
</script>

<FilamentSwatch hex={item.hexColor} showNote={full} />
<div class="detail-content">
	<p class="mono detail-code">{item.code}</p>
	{#if full}<h1>{item.colorName}</h1>{:else}<h2>{item.colorName}</h2>{/if}
	<p class="muted">{subtitle}</p>
	{#if availability}
		{@render availability()}
	{:else}<p class="availability-indicator" class:unavailable={!item.available}>
			<span aria-hidden="true"></span>{item.available ? 'Disponible' : 'No disponible'}
		</p>{/if}
	<div class="copy-actions">
		<CopyButton value={shareUrl} label="URL" text="URL" copiedMessage="URL copiada" /><CopyButton
			value={item.hexColor}
			label="HEX"
		/>
	</div>
	<dl class="specifications">
		<div>
			<dt>Material</dt>
			<dd>{item.material}</dd>
		</div>
		{#if full}<div>
				<dt>Acabado</dt>
				<dd>{item.finish}</dd>
			</div>{/if}
		{#if full}<div>
				<dt>Código del fabricante</dt>
				<dd>{item.externalId || 'Sin especificar'}</dd>
			</div>{/if}
		{#if full}<div>
				<dt>Temperatura de impresión</dt>
				<dd>{printTemp || 'Sin especificar'}</dd>
			</div>{/if}
		{#if full}<div>
				<dt>Condiciones de secado</dt>
				<dd>{dryingConditions || 'Sin especificar'}</dd>
			</div>{/if}
	</dl>
	{#if !full && (printTemp || dryingConditions)}
		<div class="quick-thermal" aria-label="Parámetros térmicos">
			{#if printTemp}
				<span class="quick-thermal-item" title="Temperatura de impresión">
					<Thermometer size={14} aria-hidden="true" />
					<span>{printTemp}</span>
				</span>
			{/if}
			{#if printTemp && dryingConditions}
				<span aria-hidden="true">·</span>
			{/if}
			{#if dryingConditions}
				<span class="quick-thermal-item" title="Condiciones de secado">
					<Wind size={14} aria-hidden="true" />
					<span>{dryingConditions}</span>
				</span>
			{/if}
		</div>
	{/if}
	{#if full}
		<section class="notes">
			<h3>Notas</h3>
			<p>{item.notes || 'Sin notas adicionales.'}</p>
		</section>
		<dl class="specifications dates">
			<div>
				<dt>Última modificación</dt>
				<dd>{date(item.updatedAt)}</dd>
			</div>
		</dl>
	{/if}
	{#if !full}<FilamentColorNote />{/if}
	{@render actions?.()}
</div>
