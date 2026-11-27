<script lang="ts">
	import { enhance } from '$app/forms';
	import Breadcrumbs from '#lib/components/Breadcrumbs.svelte';
	import SavedToast from '#lib/components/SavedToast.svelte';
	import type { PageProps } from './$types';

	let { form }: PageProps = $props();
	let feedback = $state<PageProps['form'] | undefined>();
	let pending = $state(false);
	let fileInput: HTMLInputElement;
	const summary = $derived(feedback?.preview);
	$effect(() => {
		if (form) feedback = form;
	});

	const submit: NonNullable<Parameters<typeof enhance>[1]> = () => {
		pending = true;
		return async ({ update }) => {
			await update({ reset: false });
			feedback = form;
			pending = false;
		};
	};

	function clearFile() {
		fileInput.value = '';
		feedback = undefined;
	}
</script>

<svelte:head><title>Respaldos · Filbase</title></svelte:head>
<main class="admin-page backup-page">
	<Breadcrumbs
		items={[{ label: 'Catálogo', href: '/' }, { label: 'Configuración' }, { label: 'Respaldos' }]}
	/>
	<h1>Respaldos</h1>
	<p>Exporta una copia completa del catálogo o reemplázalo desde un respaldo compatible.</p>

	{#if feedback?.restored}
		<SavedToast message={`Respaldo restaurado: ${feedback.restored.filaments} filamentos.`} />
	{/if}

	<section aria-labelledby="export-title">
		<div>
			<h2 id="export-title">Exportar catálogo</h2>
			<p>
				Incluye catálogos, relaciones, metadatos y numeración. No incluye tu cuenta ni sesiones.
			</p>
		</div>
		<a class="outline-button" href="/admin/configuracion/respaldo/exportar">Descargar JSON</a>
	</section>

	<section class="restore" aria-labelledby="restore-title">
		<div>
			<h2 id="restore-title">Restaurar catálogo</h2>
			<p>El archivo reemplazará por completo los datos actuales del catálogo; no se fusionarán.</p>
		</div>
		<form
			method="POST"
			action={summary ? '?/restore' : '?/preview'}
			enctype="multipart/form-data"
			use:enhance={submit}
		>
			<label class="file-field">
				<span>Archivo JSON</span>
				<input
					bind:this={fileInput}
					type="file"
					name="backup"
					accept="application/json,.json"
					required
					disabled={pending}
					onchange={() => (feedback = undefined)}
				/>
			</label>
			{#if feedback?.error}<p class="form-error notice" role="alert">{feedback.error}</p>{/if}
			{#if summary}
				<div class="summary" aria-live="polite">
					<h3>Resumen del respaldo</h3>
					<dl>
						<div>
							<dt>Filamentos</dt>
							<dd>{summary.filaments}</dd>
						</div>
						<div>
							<dt>Fabricantes</dt>
							<dd>{summary.manufacturers}</dd>
						</div>
						<div>
							<dt>Familias</dt>
							<dd>{summary.families}</dd>
						</div>
						<div>
							<dt>Materiales</dt>
							<dd>{summary.materials}</dd>
						</div>
						<div>
							<dt>Acabados</dt>
							<dd>{summary.finishes}</dd>
						</div>
						<div>
							<dt>Último número FIL</dt>
							<dd>{summary.lastFilamentNumber}</dd>
						</div>
					</dl>
					<p>
						Exportado el {new Date(summary.exportedAt).toLocaleString()} con Filbase v{summary.appVersion}.
					</p>
				</div>
				<p class="danger-note"><strong>Esta acción reemplazará todo el catálogo actual.</strong></p>
				<div class="actions">
					<button class="danger-button" name="confirm" value="restore" disabled={pending}
						>Confirmar restauración</button
					>
					<button type="button" class="outline-button" disabled={pending} onclick={clearFile}
						>Cancelar</button
					>
				</div>
			{:else}
				<button class="primary" disabled={pending}
					>{pending ? 'Validando…' : 'Validar respaldo'}</button
				>
			{/if}
		</form>
	</section>
</main>

<style>
	.backup-page {
		max-width: 800px;
	}
	section {
		display: grid;
		grid-template-columns: minmax(0, 1fr) auto;
		gap: 24px;
		align-items: start;
		padding: 24px 12px;
		border-bottom: 1px solid var(--border);
	}
	section h2,
	section h3,
	section p {
		margin: 0;
	}
	section h2 {
		font-size: 16px;
	}
	section > div > p,
	.summary > p {
		margin-top: 6px;
		color: var(--muted);
		font-size: 14px;
	}
	.restore {
		grid-template-columns: 1fr;
	}
	.restore form {
		display: grid;
		gap: 16px;
		max-width: 620px;
	}
	.file-field {
		display: grid;
		gap: 7px;
		font-size: 13px;
		font-weight: 600;
	}
	.file-field input {
		font: inherit;
	}
	.summary {
		padding: 16px;
		background: var(--soft);
		border: 1px solid var(--border);
		border-radius: 6px;
	}
	.summary h3 {
		font-size: 14px;
	}
	dl {
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: 12px;
		margin: 14px 0;
	}
	dl div {
		display: grid;
		gap: 2px;
	}
	dt {
		color: var(--muted);
		font-size: 12px;
	}
	dd {
		margin: 0;
		font-weight: 650;
		font-variant-numeric: tabular-nums;
	}
	.danger-note {
		color: var(--danger);
	}
	.actions {
		display: flex;
		flex-wrap: wrap;
		gap: 10px;
	}
	.danger-button {
		padding: 10px 16px;
		border: 1px solid var(--danger-fill);
		border-radius: 4px;
		background: var(--danger-fill);
		color: var(--danger-text);
		font: inherit;
		font-weight: 650;
		cursor: pointer;
	}
	@media (max-width: 640px) {
		section {
			grid-template-columns: 1fr;
		}
		dl {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
	}
</style>
