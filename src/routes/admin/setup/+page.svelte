<script lang="ts">
	import type { PageProps } from './$types';
	let { data, form }: PageProps = $props();
</script>

<svelte:head
	><title>Crear cuenta · ControlFil</title><meta
		name="referrer"
		content="same-origin"
	/></svelte:head
>
<main class="admin-page narrow">
	<h1>Crea tu cuenta</h1>
	<p>Esta será la única cuenta administrativa de ControlFil.</p>
	<form method="POST" class="admin-form">
		<input type="hidden" name="token" value={data.token} /><label class="line-field">
			<input
				name="username"
				placeholder=" "
				autocomplete="username"
				autocapitalize="none"
				spellcheck={false}
				value={form?.username ?? 'admin'}
				maxlength="64"
				required
			/>
			<span class="field-label">Usuario</span>
		</label><label class="line-field"
			><input
				placeholder=" "
				name="password"
				type="password"
				minlength="12"
				maxlength="200"
				autocomplete="new-password"
				required
			/><span class="field-label">Contraseña nueva</span></label
		><label class="line-field"
			><input
				placeholder=" "
				name="confirm"
				type="password"
				minlength="12"
				maxlength="200"
				autocomplete="new-password"
				required
			/><span class="field-label">Repite la contraseña</span></label
		>
		<p>Usa al menos 12 caracteres.</p>
		{#if form?.message}<p class="form-error" role="alert">{form.message}</p>{/if}<button
			class="primary">Crear cuenta</button
		>
	</form>
</main>
