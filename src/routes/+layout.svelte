<script lang="ts">
	import favicon from '#lib/assets/favicon.svg';
	import '#lib/styles/app.css';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
</svelte:head>

<div class="shell">
	<header class="app-header">
		<a href="/" class="wordmark" aria-label="ControlFil, catálogo"
			><img src={favicon} alt="" />ControlFil</a
		>
		<nav class="header-nav" aria-label="Principal">
			<a href="/" class="nav-catalog">Catálogo</a><span
				class="future-admin"
				title="Disponible en el hito de administración">Administración · próximamente</span
			>
		</nav>
	</header>
	{@render children()}
	<footer class="app-footer">
		<span>ControlFil · Catálogo de filamentos</span><span
			>El color digital es una referencia aproximada.</span
		>
	</footer>
</div>
