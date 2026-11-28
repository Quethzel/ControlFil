<script lang="ts">
	let { available, change }: { available: boolean; change: (available: boolean) => Promise<void> } =
		$props();
	let pending = $state(false),
		message = $state('');

	async function toggle() {
		if (pending) return;
		pending = true;
		message = '';
		try {
			await change(!available);
		} catch (error) {
			message = error instanceof Error ? error.message : 'No se pudo cambiar la disponibilidad.';
		} finally {
			pending = false;
		}
	}
</script>

<div class="availability-form">
	<button
		type="button"
		role="switch"
		aria-label="Disponibilidad"
		aria-checked={available}
		aria-busy={pending}
		disabled={pending}
		class="availability-toggle"
		onclick={toggle}
	>
		<span class="switch-track" class:checked={available} aria-hidden="true"
			><span class="switch-thumb"></span></span
		>
		<span>{available ? 'Disponible' : 'No disponible'}</span>
	</button>
	{#if message}<p role="alert" class="form-error">{message}</p>{/if}
</div>
