<script lang="ts">
	import Breadcrumbs from './Breadcrumbs.svelte';
	let {
		catalogHref = '/',
		code,
		editing = false
	}: { catalogHref?: string; code?: string; editing?: boolean } = $props();
	const items = $derived([
		{ label: 'Catálogo', href: catalogHref },
		...(editing && code ? [{ label: code, href: `/filamentos/${code}` }] : []),
		{ label: editing ? 'Edición' : (code ?? 'Nuevo filamento') }
	]);
</script>

<Breadcrumbs {items} />
