<script lang="ts">
	import { getAccessContext } from '../access-context';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();
	const access = getAccessContext();
</script>

{#if access.status === 'administrator'}
	{@render children()}
{:else}
	<main class="admin-page">
		<h1>Administración</h1>
		{#if access.status === 'loading'}
			<p role="status">Comprobando el acceso…</p>
		{:else if access.status === 'unavailable'}
			<p class="form-error" role="alert">No se pudo comprobar el acceso. Inténtalo de nuevo.</p>
			<button class="outline-button" onclick={() => location.reload()}>Reintentar</button>
		{:else}
			<p>Inicia sesión con una cuenta Google autorizada.</p>
			<a class="outline-button" href="/firebase/acceso">Ir a acceso</a>
		{/if}
	</main>
{/if}
