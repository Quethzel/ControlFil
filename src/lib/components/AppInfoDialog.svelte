<script lang="ts">
	import { ExternalLink, X } from '@lucide/svelte';
	import { tick } from 'svelte';
	import { getReleaseNote } from '#lib/release-notes.js';

	let { dialog = $bindable() }: { dialog?: HTMLDialogElement } = $props();
	let selected = $state<'about' | 'release'>('about');
	let aboutTab: HTMLButtonElement;
	let releaseTab: HTMLButtonElement;
	const componentId = $props.id();
	const titleId = `${componentId}-title`;
	const aboutTabId = `${componentId}-about-tab`;
	const releaseTabId = `${componentId}-release-tab`;
	const aboutId = `${componentId}-about`;
	const releaseId = `${componentId}-release`;
	const note = getReleaseNote(__APP_VERSION__);
	const releaseDate = note
		? new Intl.DateTimeFormat('es-MX', { dateStyle: 'long', timeZone: 'UTC' }).format(
				new Date(`${note.publishedOn}T00:00:00Z`)
			)
		: '';

	function select(tab: 'about' | 'release', focus = false) {
		selected = tab;
		if (focus) void tick().then(() => (tab === 'about' ? aboutTab : releaseTab).focus());
	}

	function handleTabKey(event: KeyboardEvent) {
		if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
		event.preventDefault();
		select(selected === 'about' ? 'release' : 'about', true);
	}
</script>

<dialog
	bind:this={dialog}
	class="info-dialog"
	aria-labelledby={titleId}
	onclick={(event) => {
		if (event.target === dialog) dialog?.close();
	}}
	onclose={() => (selected = 'about')}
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
		<div class="info-tabs" role="tablist" aria-label="Información de la aplicación">
			<button
				bind:this={aboutTab}
				id={aboutTabId}
				type="button"
				role="tab"
				aria-selected={selected === 'about'}
				aria-controls={aboutId}
				tabindex={selected === 'about' ? 0 : -1}
				onkeydown={handleTabKey}
				onclick={() => select('about')}>About</button
			>
			<button
				bind:this={releaseTab}
				id={releaseTabId}
				type="button"
				role="tab"
				aria-selected={selected === 'release'}
				aria-controls={releaseId}
				tabindex={selected === 'release' ? 0 : -1}
				onkeydown={handleTabKey}
				onclick={() => select('release')}>Release notes</button
			>
		</div>
		<div id={aboutId} role="tabpanel" aria-labelledby={aboutTabId} hidden={selected !== 'about'}>
			<p class="product-name">FILBASE</p>
			<p>
				Catálogo digital para organizar y consultar filamentos y muestras físicas de impresión 3D.
			</p>
			<a href="https://github.com/Quethzel/ControlFil" target="_blank" rel="noreferrer">
				Repositorio en GitHub <ExternalLink size={16} aria-hidden="true" />
			</a>
		</div>
		<div
			id={releaseId}
			role="tabpanel"
			aria-labelledby={releaseTabId}
			hidden={selected !== 'release'}
		>
			<h3>Versión v{__APP_VERSION__}</h3>
			{#if note}
				<p class="release-date">
					Publicada el <time datetime={note.publishedOn}>{releaseDate}</time>
				</p>
				<p>{note.summary}</p>
				<ul>
					{#each note.changes as change}
						<li>{change}</li>
					{/each}
				</ul>
			{:else}
				<p role="status">
					Todavía no hay notas locales para esta versión. Consulta el repositorio para conocer su
					historial.
				</p>
			{/if}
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
	.info-tabs {
		display: flex;
		gap: 20px;
		margin-top: 18px;
		border-bottom: 1px solid var(--divider);
	}
	.info-tabs button {
		min-height: 44px;
		padding: 8px 2px;
		color: var(--muted);
		border-bottom: 2px solid transparent;
	}
	.info-tabs button[aria-selected='true'] {
		color: var(--text);
		border-bottom-color: var(--accent);
	}
	[role='tabpanel'] {
		padding-top: 24px;
		line-height: 1.6;
	}
	[role='tabpanel'][hidden] {
		display: none;
	}
	[role='tabpanel'] p,
	[role='tabpanel'] li {
		font-size: 14px;
	}
	[role='tabpanel'] a {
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
	[role='tabpanel'] h3 {
		margin-bottom: 6px;
	}
	.release-date {
		color: var(--muted);
	}
	[role='tabpanel'] ul {
		padding-inline-start: 20px;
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
