<script lang="ts">
	import { ExternalLink, X } from '@lucide/svelte';

	let { dialog = $bindable() }: { dialog?: HTMLDialogElement } = $props();
	const componentId = $props.id();
	const titleId = `${componentId}-title`;
</script>

<dialog
	bind:this={dialog}
	class="info-dialog"
	aria-labelledby={titleId}
	onclick={(event) => {
		if (event.target === dialog) dialog?.close();
	}}
>
	<div class="info-panel">
		<header>
			<h2 id={titleId}>Información de FILBASE</h2>
			<button
				type="button"
				class="icon-button"
				aria-label="Cerrar información"
				onclick={() => dialog?.close()}
			>
				<X size={20} aria-hidden="true" />
			</button>
		</header>
		<div class="info-content">
			<p class="product-name">FILBASE</p>
			<p>
				Catálogo digital para organizar y consultar filamentos y muestras físicas de impresión 3D.
			</p>
			<a href="https://github.com/Quethzel/ControlFil" target="_blank" rel="noreferrer">
				Repositorio en GitHub <ExternalLink size={16} aria-hidden="true" />
			</a>
		</div>
	</div>
</dialog>

<style>
	.info-dialog {
		width: min(620px, calc(100% - 32px));
		max-height: min(720px, calc(100dvh - 32px));
		padding: 0;
		border: 1px solid var(--border);
		border-radius: 8px;
		box-shadow: 0 18px 60px var(--shadow);
	}
	.info-panel {
		padding: 24px;
	}
	header {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 20px;
	}
	header h2 {
		margin: 0;
		font-size: 22px;
	}
	.info-content {
		padding-top: 24px;
		line-height: 1.6;
	}
	.info-content p {
		font-size: 14px;
	}
	.info-content a {
		display: inline-flex;
		align-items: center;
		gap: 7px;
		font-size: 14px;
		font-weight: 600;
	}
	.product-name {
		font-size: 20px;
		font-weight: 750;
		letter-spacing: 0.08em;
	}
	@media (max-width: 640px) {
		.info-dialog {
			width: calc(100% - 24px);
			max-height: calc(100dvh - 24px);
		}
		.info-panel {
			padding: 18px;
		}
		header h2 {
			font-size: 19px;
		}
	}
</style>
