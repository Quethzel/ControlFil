<script lang="ts">
	import CatalogSettings from '#lib/components/CatalogSettings.svelte';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
</script>

<CatalogSettings catalogs={data.catalogs} {form} />
