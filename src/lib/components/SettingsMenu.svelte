<script lang="ts">
	import { afterNavigate } from '$app/navigation';
	import { page } from '$app/state';
	import { ChevronDown } from '@lucide/svelte';

	const links = [
		{ href: '/admin/configuracion', label: 'Filamentos' },
		{ href: '/admin/configuracion/cuenta', label: 'Cuenta' },
		{ href: '/admin/configuracion/respaldo', label: 'Respaldos' }
	];
	let menu: HTMLDetailsElement;
	let trigger: HTMLElement;
	afterNavigate(() => {
		if (menu) menu.open = false;
	});
</script>

<svelte:window
	onclick={(event) => {
		if (menu.open && event.target instanceof Node && !menu.contains(event.target))
			menu.open = false;
	}}
	onkeydown={(event) => {
		if (
			event.key === 'Escape' &&
			menu.open &&
			event.target instanceof Node &&
			menu.contains(event.target)
		) {
			event.preventDefault();
			menu.open = false;
			trigger.focus();
		}
	}}
/>

<details bind:this={menu}>
	<summary class="text-button" bind:this={trigger}
		>Configuración <ChevronDown size={14} aria-hidden="true" /></summary
	>
	<ul>
		{#each links as link}
			<li>
				<a
					href={link.href}
					aria-current={page.url.pathname === link.href ? 'page' : undefined}
					onclick={() => (menu.open = false)}>{link.label}</a
				>
			</li>
		{/each}
	</ul>
</details>

<style>
	details {
		position: relative;
	}
	summary {
		display: flex;
		align-items: center;
		gap: 4px;
		list-style: none;
	}
	summary::-webkit-details-marker {
		display: none;
	}
	ul {
		position: absolute;
		z-index: 5;
		inset-inline-end: 0;
		width: max-content;
		margin: 8px 0 0;
		padding: 4px;
		list-style: none;
		background: var(--surface-raised);
		border: 1px solid var(--border);
		border-radius: 4px;
		box-shadow: 0 4px 16px var(--shadow);
	}
	a {
		display: block;
		padding: 10px 12px;
		text-decoration: none;
	}
	a:hover,
	a:focus-visible,
	a[aria-current] {
		background: var(--soft);
	}
	@media (max-width: 700px) {
		summary {
			font-size: 12px;
		}
	}
</style>
