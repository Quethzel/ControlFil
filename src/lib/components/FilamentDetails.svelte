<script lang="ts">
	import CopyButton from './CopyButton.svelte';
	import { onMount, type Snippet } from 'svelte';
	import type { Filament } from '#lib/server/search/catalog.js';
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
</script>

<div
	class="detail-swatch"
	style:background-color={item.hexColor}
	role="img"
	aria-label={`Muestra aproximada ${item.hexColor}`}
></div>
<div class="detail-content">
	<p class="mono detail-code">{item.code}</p>
	{#if full}<h1>{item.colorName}</h1>{:else}<h2>{item.colorName}</h2>{/if}
	<p class="muted">{item.manufacturer} · {item.family}</p>
	{#if availability}
		{@render availability()}
	{:else}<p class="availability-indicator" class:unavailable={!item.available}>
			<span aria-hidden="true"></span>{item.available ? 'Disponible' : 'No disponible'}
		</p>{/if}
	<div class="copy-actions">
		<CopyButton value={item.code} label="ID" /><CopyButton value={item.hexColor} label="HEX" />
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
				<dt>Código de color del fabricante</dt>
				<dd>{item.externalId || 'Sin especificar'}</dd>
			</div>{/if}
	</dl>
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
	<p class="color-note">
		El color digital es aproximado. Consulta la muestra física para evaluar el material.
	</p>
	{@render actions?.()}
</div>
