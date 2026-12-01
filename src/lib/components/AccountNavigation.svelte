<script lang="ts">
	import { afterNavigate } from '$app/navigation';
	import { ChevronDown, UserRound } from '@lucide/svelte';
	import type { User } from 'firebase/auth';
	import { tick } from 'svelte';
	import { accountNavigationName } from '#lib/account.js';

	let {
		user,
		busy,
		signOut
	}: {
		user?: User;
		busy: boolean;
		signOut: () => Promise<void>;
	} = $props();
	const menuId = $props.id();
	const name = $derived(accountNavigationName(user?.displayName));
	const photoURL = $derived(user?.photoURL);
	let failedPhoto = $state<string>();
	let open = $state(false);
	let navigation: HTMLDivElement;
	let trigger = $state<HTMLButtonElement>();
	let visitorLink = $state<HTMLAnchorElement>();

	afterNavigate(() => close());

	$effect.pre(() => {
		if (user) return;
		close();
		if (navigation?.contains(document.activeElement)) {
			void tick().then(() => visitorLink?.focus());
		}
	});

	function close(restoreFocus = false) {
		open = false;
		if (restoreFocus) trigger?.focus();
	}

	function closeOutside(event: Event) {
		if (open && event.target instanceof Node && !navigation.contains(event.target)) close();
	}

	function onKeydown(event: KeyboardEvent) {
		if (open && event.key === 'Escape' && !event.defaultPrevented) {
			event.preventDefault();
			close(true);
		}
	}
</script>

<svelte:document onclick={closeOutside} onfocusin={closeOutside} onkeydown={onKeydown} />

{#snippet avatar()}
	<span class="avatar" aria-hidden="true">
		{#if photoURL && photoURL !== failedPhoto}
			{#key photoURL}
				{@const src = photoURL}
				<img {src} alt="" referrerpolicy="no-referrer" onerror={() => (failedPhoto = src)} />
			{/key}
		{:else}
			<UserRound size={17} />
		{/if}
	</span>
{/snippet}

<div class="account-navigation" bind:this={navigation}>
	{#if user}
		<button
			bind:this={trigger}
			type="button"
			class="account-trigger"
			aria-expanded={open}
			aria-controls={menuId}
			title={name}
			onclick={() => (open = !open)}
		>
			{@render avatar()}
			<span class="account-name">{name}</span>
			<ChevronDown size={14} aria-hidden="true" />
		</button>
		<ul id={menuId} class="account-options" hidden={!open}>
			<li>
				<a href="/admin/configuracion" onclick={() => close(true)}>Configuración de filamentos</a>
			</li>
			<li><a href="/admin/cuenta" onclick={() => close(true)}>Cuenta</a></li>
			<li>
				<button
					type="button"
					disabled={busy}
					onclick={() => {
						close(true);
						void signOut();
					}}>Cerrar sesión</button
				>
			</li>
		</ul>
	{:else}
		<a
			bind:this={visitorLink}
			class="account-trigger"
			href="/acceso"
			aria-label="Cuenta"
			title="Cuenta"
		>
			{@render avatar()}
		</a>
	{/if}
</div>

<style>
	.account-navigation {
		position: relative;
		min-width: 0;
	}
	.account-trigger {
		display: flex;
		align-items: center;
		gap: 8px;
		min-height: 44px;
		max-width: 100%;
		padding: 0 4px;
		font-size: 14px;
		font-weight: 600;
		text-decoration: none;
	}
	.account-trigger:hover,
	.account-trigger[aria-expanded='true'] {
		color: var(--accent);
	}
	.account-name {
		max-width: 18ch;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.avatar {
		display: grid;
		place-items: center;
		flex: none;
		width: 32px;
		height: 32px;
		border-radius: 50%;
		background: var(--soft);
		box-shadow: inset 0 0 0 1px var(--border);
		overflow: hidden;
	}
	.avatar img {
		width: 100%;
		height: 100%;
		object-fit: cover;
	}
	.account-options {
		position: absolute;
		z-index: 5;
		inset-block-start: calc(100% + 4px);
		inset-inline-end: 0;
		width: max-content;
		max-width: calc(100vw - 40px);
		margin: 0;
		padding: 4px;
		list-style: none;
		border: 1px solid var(--border);
		border-radius: 8px;
		background: var(--surface-raised);
		box-shadow: 0 6px 20px var(--shadow);
	}
	.account-options a,
	.account-options button {
		display: flex;
		align-items: center;
		min-height: 44px;
		width: 100%;
		padding: 8px 12px;
		border-radius: 4px;
		font-size: 14px;
		text-align: start;
		text-decoration: none;
	}
	.account-options a:hover,
	.account-options button:hover {
		background: var(--soft);
	}
	.account-options :focus-visible {
		outline-offset: -3px;
	}
	@media (max-width: 640px) {
		.account-trigger {
			gap: 4px;
			padding-inline: 2px;
		}
		.avatar {
			width: 28px;
			height: 28px;
		}
	}
</style>
