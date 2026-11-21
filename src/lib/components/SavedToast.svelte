<script lang="ts">
	import { onMount } from 'svelte';
	import { X } from '@lucide/svelte';

	let { message }: { message: string } = $props();
	let visible = $state(true);
	onMount(() => {
		const timer = setTimeout(() => (visible = false), 4000);
		return () => clearTimeout(timer);
	});
</script>

{#if visible}
	<div class="saved-toast" role="status">
		<span>{message}</span>
		<button type="button" aria-label="Cerrar confirmación" onclick={() => (visible = false)}>
			<X size={17} />
		</button>
	</div>
{/if}
