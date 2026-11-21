<script lang="ts">
	let {
		catalogHref = '/',
		code,
		editing = false
	}: { catalogHref?: string; code?: string; editing?: boolean } = $props();
</script>

<nav aria-label="Ruta de navegación">
	<ol>
		<li><a href={catalogHref}>Catálogo</a></li>
		{#if editing && code}
			<li><span aria-hidden="true">/</span><a href={`/filamentos/${code}`}>{code}</a></li>
		{/if}
		<li>
			<span aria-hidden="true">/</span>
			<span aria-current="page">{editing ? 'Edición' : (code ?? 'Nuevo filamento')}</span>
		</li>
	</ol>
</nav>

<style>
	nav {
		margin-bottom: 24px;
		font-size: 13px;
	}
	ol,
	li {
		display: flex;
		align-items: baseline;
		gap: 8px;
	}
	ol {
		flex-wrap: wrap;
		margin: 0;
		padding: 0;
		list-style: none;
	}
	span[aria-hidden] {
		color: #62666b;
	}
	[aria-current] {
		font-weight: 600;
	}
</style>
