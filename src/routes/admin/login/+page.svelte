<script lang="ts">
	import SavedToast from '#lib/components/SavedToast.svelte';
	import type { PageProps } from './$types';
	let { data, form }: PageProps = $props();
</script>

<svelte:head><title>Administración · ControlFil</title></svelte:head>
<main class="admin-page narrow">
	<a class="back-link" href="/">Volver al catálogo</a>
	<h1>Administración</h1>
	{#if data.accountChange && !form}
		<SavedToast
			message={data.accountChange === 'username'
				? 'Usuario actualizado. Vuelve a iniciar sesión.'
				: 'Contraseña actualizada. Vuelve a iniciar sesión.'}
		/>
	{/if}
	{#if data.configured}<p>Accede para gestionar tus filamentos.</p>
		<form method="POST" class="admin-form">
			<label class="line-field">
				<input
					name="username"
					placeholder=" "
					autocomplete="username"
					autocapitalize="none"
					spellcheck={false}
					value={form?.username ?? ''}
					maxlength="64"
					required
				/>
				<span class="field-label">Usuario</span>
			</label><label class="line-field"
				><input
					placeholder=" "
					name="password"
					type="password"
					autocomplete="current-password"
					required
					maxlength="200"
				/><span class="field-label">Contraseña</span></label
			>{#if form?.message}<p class="form-error" role="alert">{form.message}</p>{/if}<button
				class="primary">Iniciar sesión</button
			>
		</form>
	{:else}<p>Primero crea tu cuenta desde un enlace privado de configuración.</p>
		<p>En la terminal de ControlFil ejecuta:</p>
		<pre>npm run admin:setup</pre>
		<p>Abre el enlace que aparezca. Caduca en 30 minutos y solo funciona una vez.</p>{/if}
</main>
