<script lang="ts">
	import Breadcrumbs from '#lib/components/Breadcrumbs.svelte';
	import type { PageProps } from './$types';
	let { data, form }: PageProps = $props();
</script>

<svelte:head><title>Cuenta · ControlFil</title></svelte:head>
<main class="admin-page">
	<Breadcrumbs
		items={[{ label: 'Catálogo', href: '/' }, { label: 'Configuración' }, { label: 'Cuenta' }]}
	/>
	<section class="admin-section narrow">
		<h1>Cuenta</h1>
		<p>Al cambiar el usuario o la contraseña se cerrarán todas las sesiones.</p>
		<form method="POST" action="?/username" class="admin-form">
			<label class="line-field">
				<input
					name="username"
					placeholder=" "
					autocomplete="off"
					autocapitalize="none"
					spellcheck={false}
					maxlength="64"
					required
					value={form?.field === 'username' ? form.username : data.username}
				/>
				<span class="field-label">Usuario</span>
			</label>
			<label class="line-field">
				<input
					name="current"
					placeholder=" "
					type="password"
					autocomplete="current-password"
					required
					maxlength="200"
				/>
				<span class="field-label">Contraseña actual</span>
			</label>
			{#if form?.field === 'username'}<p class="form-error" role="alert">{form.message}</p>{/if}
			<button class="primary">Cambiar usuario</button>
		</form>
	</section>
	<section class="admin-section narrow">
		<h2>Cambiar contraseña</h2>
		<form method="POST" action="?/password" class="admin-form">
			<input type="hidden" name="username" autocomplete="username" value={data.username} />
			<label class="line-field"
				><input
					placeholder=" "
					type="password"
					name="current"
					autocomplete="current-password"
					required
					maxlength="200"
				/><span class="field-label">Contraseña actual</span></label
			><label class="line-field"
				><input
					placeholder=" "
					type="password"
					name="next"
					autocomplete="new-password"
					required
					minlength="12"
					maxlength="200"
				/><span class="field-label">Contraseña nueva</span></label
			><label class="line-field"
				><input
					placeholder=" "
					type="password"
					name="confirm"
					autocomplete="new-password"
					required
					minlength="12"
					maxlength="200"
				/><span class="field-label">Repite la nueva contraseña</span></label
			>{#if form?.field === 'password'}<p class="form-error" role="alert">{form.message}</p>{/if}
			<button class="primary">Cambiar contraseña</button>
		</form>
	</section>
</main>
