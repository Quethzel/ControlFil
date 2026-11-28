<script lang="ts">
	import { getAccessContext } from './access-context';

	const access = getAccessContext();
</script>

<svelte:head><title>Bienvenida · Filbase</title></svelte:head>

<main class="admin-page narrow">
	<h1>Catálogo de filamentos</h1>
	{#if access.message}<p class="form-error" role="alert">{access.message}</p>{/if}
	{#if access.status === 'loading'}
		<p role="status">Comprobando el acceso…</p>
	{:else if access.status === 'administrator' && !access.message}
		<p role="status">Abriendo el catálogo…</p>
	{:else}
		{#if access.status === 'unauthorized'}
			<p class="form-error" role="alert">
				Esta cuenta de Google no está autorizada para administrar Filbase. Puedes usar otra cuenta o
				explorar como invitado.
			</p>
		{:else if access.status === 'unavailable'}
			<p class="form-error" role="alert">
				No se pudo comprobar la autorización. Inténtalo de nuevo o explora como invitado.
			</p>
		{/if}
		<div class="access-actions">
			<button class="primary" onclick={access.signIn} disabled={access.busy}>
				Continuar con Google
			</button>
			<button class="outline-button" onclick={access.explore} disabled={access.busy}>
				Explorar como invitado
			</button>
		</div>
		{#if access.busy}<p class="muted" role="status">Conectando…</p>{/if}
	{/if}
</main>

<style>
	.access-actions {
		display: flex;
		flex-wrap: wrap;
		gap: 12px;
		margin: 24px 0 12px;
	}
</style>
