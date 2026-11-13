<script lang="ts">
	let {
		label,
		name,
		options,
		value = $bindable(''),
		error
	}: {
		label: string;
		name: string;
		options: { id: number; name: string }[];
		value?: string;
		error?: string;
	} = $props();
	let search = $state('');
	const filtered = $derived(
		options.filter((o) => o.name.toLocaleLowerCase().includes(search.toLocaleLowerCase()))
	);
</script>

<div class="catalog-select">
	<label
		>{label}<input
			type="search"
			aria-label={`Buscar ${label.toLowerCase()}`}
			placeholder="Buscar opciones…"
			bind:value={search}
		/></label
	><select {name} aria-label={label} bind:value required aria-invalid={!!error}
		><option value="">Seleccionar</option
		>{#each options as o}{#if filtered.includes(o) || String(o.id) === value}<option
					value={String(o.id)}>{o.name}</option
				>{/if}{/each}</select
	>{#if error}<span class="form-error">{error}</span>{/if}
</div>
