<script lang="ts">
	import Breadcrumbs from '#lib/components/Breadcrumbs.svelte';
	import SoundSetting from '#lib/components/SoundSetting.svelte';
	import ThemeSetting from '#lib/components/ThemeSetting.svelte';
	import { getAccessContext } from '../../access-context';

	const access = getAccessContext();
</script>

<main class="admin-page narrow">
	<Breadcrumbs items={[{ label: 'Catálogo', href: '/' }, { label: 'Cuenta' }]} />
	<h1>Cuenta</h1>
	<dl>
		<div class="identity-row">
			<dt>Nombre</dt>
			<dd>{access.user?.displayName?.trim() || 'No disponible'}</dd>
		</div>
		<div class="identity-row">
			<dt>Correo electrónico</dt>
			<dd>{access.user?.email || 'No disponible'}</dd>
		</div>
	</dl>
	<ThemeSetting />
	<SoundSetting />
</main>

<style>
	dl {
		margin: 24px 0 0;
		border-top: 1px solid var(--border);
	}
	.identity-row {
		display: grid;
		grid-template-columns: minmax(100px, 1fr) minmax(0, 2fr);
		gap: 12px;
		padding: 15px 12px;
		border-bottom: 1px solid var(--border);
		font-size: 14px;
	}
	dt {
		font-weight: 600;
	}
	dd {
		margin: 0;
		overflow-wrap: anywhere;
	}
	@media (max-width: 640px) {
		.identity-row {
			grid-template-columns: minmax(0, 1fr);
		}
	}
</style>
