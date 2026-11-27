<script lang="ts">
	import { page } from '$app/state';
	import AppShell from '#lib/components/AppShell.svelte';
	import SettingsMenu from '#lib/components/SettingsMenu.svelte';
	import favicon from '#lib/assets/favicon.svg';
	import '#lib/styles/app.css';
	import type { LayoutProps } from './$types';

	let { children, data }: LayoutProps = $props();
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
</svelte:head>

{#if page.route.id?.startsWith('/firebase/')}
	{@render children()}
{:else}
	<AppShell>
		{#snippet navigation()}
			{#if data.admin}<a href="/admin/filamentos/nuevo">Nuevo filamento</a><SettingsMenu />
				<form method="POST" action="/admin/logout">
					<button class="text-button">Salir</button>
				</form>{:else}<a href="/admin/login">Administración</a>{/if}
		{/snippet}
		{@render children()}
	</AppShell>
{/if}
