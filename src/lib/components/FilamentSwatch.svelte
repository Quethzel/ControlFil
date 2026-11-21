<script lang="ts">
	let { hex }: { hex: string } = $props();
	const valid = $derived(/^#[0-9a-f]{6}$/i.test(hex));
</script>

<div class="filament-sample">
	<div
		class="detail-swatch"
		style:background-color={valid ? hex : '#ffffff'}
		role="img"
		aria-label={valid ? `Muestra aproximada ${hex.toUpperCase()}` : 'Muestra sin color válido'}
	></div>
	<p class="color-note">
		El color digital es aproximado. Consulta la muestra física para evaluar el material.
	</p>
</div>
