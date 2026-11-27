<script lang="ts">
	import Breadcrumbs from './Breadcrumbs.svelte';
	let {
		catalogHref = '/',
		detailHref,
		code,
		editing = false
	}: { catalogHref?: string; code?: string; editing?: boolean; detailHref?: string } = $props();
	const items = $derived([
		{ label: 'Catálogo', href: catalogHref },
		...(editing && code ? [{ label: code, href: detailHref ?? `/filamentos/${code}` }] : []),
		{ label: editing ? 'Edición' : (code ?? 'Nuevo filamento') }
	]);
</script>

<Breadcrumbs {items} />
