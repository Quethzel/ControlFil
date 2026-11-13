<script lang="ts">
	import type { PageProps } from './$types';
	let { data, form }: PageProps = $props();
</script>

<svelte:head
	><title>Crear contraseña · ControlFil</title><meta
		name="referrer"
		content="same-origin"
	/></svelte:head
>
<main class="admin-page narrow">
	<h1>Crea tu contraseña</h1>
	<p>Esta será la única cuenta administrativa de ControlFil.</p>
	<form method="POST" class="admin-form">
		<input type="hidden" name="token" value={data.token} /><label
			>Contraseña nueva<input
				name="password"
				type="password"
				minlength="12"
				maxlength="200"
				autocomplete="new-password"
				required
			/></label
		><label
			>Repite la contraseña<input
				name="confirm"
				type="password"
				minlength="12"
				maxlength="200"
				autocomplete="new-password"
				required
			/></label
		>
		<p>Usa al menos 12 caracteres.</p>
		{#if form?.message}<p class="form-error" role="alert">{form.message}</p>{/if}<button
			class="primary">Crear cuenta</button
		>
	</form>
</main>
