<script lang="ts">
	import { Copy, Check } from '@lucide/svelte';
	let {
		value,
		label,
		text = value,
		copiedMessage = `${label} copiado`
	}: {
		value: string;
		label: string;
		text?: string;
		copiedMessage?: string;
	} = $props();
	let copied = $state(false),
		message = $state('');
	let timer: ReturnType<typeof setTimeout> | undefined;

	$effect(() => {
		void value;
		copied = false;
		message = '';
		clearTimeout(timer);
		return () => clearTimeout(timer);
	});

	async function copy() {
		clearTimeout(timer);
		try {
			await navigator.clipboard.writeText(value);
			copied = true;
			message = copiedMessage;
			timer = setTimeout(() => {
				copied = false;
			}, 2000);
		} catch {
			copied = false;
			message = `No se pudo copiar. Selecciona el valor: ${value}`;
		}
	}
</script>

<button
	type="button"
	class="copy-button"
	onclick={copy}
	aria-label={`Copiar ${label}`}
	title={`Copiar ${value}`}
>
	{#if copied}<Check size={15} aria-hidden="true" />{:else}<Copy
			size={15}
			aria-hidden="true"
		/>{/if}<span>{text}</span>
</button>
<span class="sr-only" aria-live="polite">{message}</span>
