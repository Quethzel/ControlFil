<script lang="ts">
	import Welcome from './Welcome.svelte';
	import CatalogPage from './CatalogPage.svelte';
	import { getAccessContext } from './access-context';

	const access = getAccessContext();
</script>

{#if access.welcome}
	<Welcome />
{:else}
	<CatalogPage />
{/if}
