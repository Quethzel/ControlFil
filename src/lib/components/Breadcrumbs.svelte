<script lang="ts">
	let { items }: { items: { label: string; href?: string }[] } = $props();
</script>

<nav aria-label="Ruta de navegación">
	<ol>
		{#each items as item, index}
			<li>
				{#if index > 0}<span aria-hidden="true">/</span>{/if}
				{#if index === items.length - 1}
					<span aria-current="page">{item.label}</span>
				{:else if item.href}
					<a href={item.href}>{item.label}</a>
				{:else}
					<span>{item.label}</span>
				{/if}
			</li>
		{/each}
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
		color: var(--muted);
	}
	[aria-current] {
		font-weight: 600;
	}
</style>
