<script lang="ts">
	import PublicCatalog from '#lib/components/PublicCatalog.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<PublicCatalog {data} />
