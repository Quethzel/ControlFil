<script lang="ts">
	import { Copy, Check } from '@lucide/svelte';
	let { value, label }: { value: string; label: string } = $props();
	let copied = $state(false),
		message = $state('');
	async function copy() {
		try {
			await navigator.clipboard.writeText(value);
			copied = true;
			message = `${label} copiado`;
		} catch {
			message = `No se pudo copiar. Selecciona el valor: ${value}`;
		}
	}
</script>

<button class="copy-button" onclick={copy} aria-label={`Copiar ${label}`} title={`Copiar ${value}`}>
	{#if copied}<Check size={15} />{:else}<Copy size={15} />{/if}<span>{value}</span>
</button>
<span class="sr-only" aria-live="polite">{message}</span>
