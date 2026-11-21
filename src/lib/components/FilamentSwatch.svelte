<script lang="ts">
	import FilamentColorNote from './FilamentColorNote.svelte';
	let { hex, showNote = true }: { hex: string; showNote?: boolean } = $props();
	const valid = $derived(/^#[0-9a-f]{6}$/i.test(hex));
</script>

<div class="filament-sample">
	<div
		class="detail-swatch"
		style:background-color={valid ? hex : '#ffffff'}
		role="img"
		aria-label={valid ? `Muestra aproximada ${hex.toUpperCase()}` : 'Muestra sin color válido'}
	></div>
	{#if showNote}<FilamentColorNote />{/if}
</div>
