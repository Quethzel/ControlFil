<script lang="ts">
	import Breadcrumbs from '#lib/components/Breadcrumbs.svelte';
	import { readThemePreference, setThemePreference, type ThemePreference } from '#lib/theme.js';
	import { onMount } from 'svelte';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	const editing = $derived(form?.field ?? data.edit);
	const settings = [
		{ key: 'username', label: 'Usuario', action: 'Editar' },
		{ key: 'password', label: 'Contraseña', action: 'Cambiar contraseña' }
	] as const;
	let preference = $state<ThemePreference>();

	onMount(() => {
		preference = readThemePreference(document.documentElement);
	});
</script>

<svelte:head><title>Cuenta · Filbase</title></svelte:head>
<main class="admin-page">
	<Breadcrumbs
		items={[{ label: 'Catálogo', href: '/' }, { label: 'Configuración' }, { label: 'Cuenta' }]}
	/>
	<h1 class="sr-only">Cuenta</h1>
	{#each settings as setting (setting.key)}
		<section class="account-setting" aria-labelledby={setting.key}>
			<div class="account-row">
				<h2 id={setting.key}>{setting.label}</h2>
				{#if setting.key === 'username'}<span class="account-value">{data.username}</span>{/if}
				{#if !editing}
					<a class="outline-button" href={`?edit=${setting.key}`}>{setting.action}</a>
				{/if}
			</div>
			{#if editing === setting.key}
				<form method="POST" action={`?/${setting.key}`} class="admin-form account-form">
					{#if editing === 'username'}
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
					{:else}
						<input type="hidden" name="username" autocomplete="username" value={data.username} />
					{/if}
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
					{#if editing === 'password'}
						<label class="line-field">
							<input
								name="next"
								placeholder=" "
								type="password"
								autocomplete="new-password"
								required
								minlength="12"
								maxlength="200"
							/>
							<span class="field-label">Contraseña nueva</span>
						</label>
						<label class="line-field">
							<input
								name="confirm"
								placeholder=" "
								type="password"
								autocomplete="new-password"
								required
								minlength="12"
								maxlength="200"
							/>
							<span class="field-label">Repite la nueva contraseña</span>
						</label>
					{/if}
					{#if form?.field === setting.key}<p class="form-error" role="alert">
							{form.message}
						</p>{/if}
					<p class="color-note">Al guardar se cerrarán todas las sesiones.</p>
					<div class="account-actions">
						<button class="primary">Guardar</button>
						<a class="outline-button" href="/admin/configuracion/cuenta">Cancelar</a>
					</div>
				</form>
			{/if}
		</section>
	{/each}
	<section class="account-setting" aria-labelledby="appearance">
		<div class="account-row">
			<h2 id="appearance"><label for="theme">Apariencia</label></h2>
			<div class="theme-setting">
				<select
					id="theme"
					value={preference ?? 'auto'}
					disabled={preference === undefined}
					aria-describedby="theme-help"
					onchange={({ currentTarget }) => {
						const value = currentTarget.value as ThemePreference;
						setThemePreference(document.documentElement, value);
						preference = value;
					}}
				>
					<option value="auto">Automático (sistema)</option>
					<option value="light">Claro</option>
					<option value="dark">Oscuro</option>
				</select>
				<p id="theme-help" class="muted">La preferencia se aplica en este navegador.</p>
			</div>
		</div>
	</section>
</main>

<style>
	.account-setting {
		border-bottom: 1px solid var(--border);
		padding: 15px 12px;
	}
	.account-row {
		display: grid;
		grid-template-columns: minmax(100px, 1fr) minmax(0, 2fr) auto;
		gap: 12px;
		align-items: center;
		font-size: 14px;
	}
	.account-row h2 {
		margin: 0;
		font: inherit;
		font-weight: 600;
	}
	.account-value {
		overflow-wrap: anywhere;
	}
	.theme-setting select {
		max-width: 100%;
		min-height: 44px;
		padding: 6px 10px;
		border: 1px solid var(--control-border);
		border-radius: 4px;
		background: var(--surface);
		color: var(--text);
	}
	.theme-setting p {
		margin: 6px 0 0;
	}
	.account-row > a {
		grid-column: 3;
		justify-self: start;
	}
	.account-form {
		max-width: 440px;
		margin-top: 20px;
	}
	.account-form p {
		margin: 0;
	}
	.account-actions {
		display: flex;
		flex-wrap: wrap;
		gap: 10px;
	}
	@media (max-width: 640px) {
		.account-row {
			grid-template-columns: minmax(0, 1fr);
		}
		.account-row > a {
			grid-column: 1;
		}
	}
</style>
