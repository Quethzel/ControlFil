<script lang="ts">
	import { page } from '$app/state';
</script>

<svelte:head><title>{page.status} · ControlFil</title></svelte:head>
<main class="error-page">
	<h1>{page.status === 404 ? 'No encontramos esta ficha' : 'No se pudo abrir el catálogo'}</h1>
	<p>
		{page.status === 404
			? 'Revisa el identificador o vuelve al catálogo para buscar el filamento.'
			: 'Inténtalo de nuevo. Si el problema continúa, revisa la instalación y las migraciones de la base de datos.'}
	</p>
	<a href="/">Volver al catálogo</a>
</main>
