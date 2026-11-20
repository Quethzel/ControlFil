<script lang="ts">
	import { enhance } from '$app/forms';
	let { available }: { available: boolean } = $props();
	let pending = $state(false),
		message = $state('');
</script>

<form
	method="POST"
	action="?/availability"
	class="availability-form"
	use:enhance={() => {
		pending = true;
		message = '';
		return async ({ result, update }) => {
			try {
				if (result.type === 'error')
					message = 'No se pudo cambiar la disponibilidad. Inténtalo de nuevo.';
				else await update({ reset: false });
			} finally {
				pending = false;
			}
		};
	}}
>
	<input type="hidden" name="available" value={String(!available)} />
	<button
		type="submit"
		role="switch"
		aria-label="Disponibilidad"
		aria-checked={available}
		aria-busy={pending}
		disabled={pending}
		class="availability-toggle"
	>
		<span class="switch-track" class:checked={available} aria-hidden="true"
			><span class="switch-thumb"></span></span
		>
		<span>{available ? 'Disponible' : 'No disponible'}</span>
	</button>
	{#if message}<p role="alert" class="form-error">{message}</p>{/if}
</form>
