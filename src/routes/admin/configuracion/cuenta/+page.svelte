<script lang="ts">
	import Breadcrumbs from '#lib/components/Breadcrumbs.svelte';
	import type { PageProps } from './$types';
	let { form }: PageProps = $props();
</script>

<svelte:head><title>Cuenta · ControlFil</title></svelte:head>
<main class="admin-page">
	<Breadcrumbs
		items={[{ label: 'Catálogo', href: '/' }, { label: 'Configuración' }, { label: 'Cuenta' }]}
	/>
	<section class="admin-section narrow">
		<h1>Cambiar contraseña</h1>
		<p>Al cambiarla se cerrarán todas las sesiones.</p>
		<form method="POST" action="?/password" class="admin-form">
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
			>{#if form?.message}<p class="form-error" role="alert">{form.message}</p>{/if}
			<button class="primary">Cambiar contraseña</button>
		</form>
	</section>
</main>
