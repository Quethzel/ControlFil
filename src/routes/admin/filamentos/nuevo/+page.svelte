<script lang="ts">
	import FilamentForm from '#lib/components/FilamentForm.svelte';
	import type { PageProps } from './$types';
	let { data, form }: PageProps = $props();
</script>

{#key data.item?.code}<FilamentForm {data} {form} />{/key}
