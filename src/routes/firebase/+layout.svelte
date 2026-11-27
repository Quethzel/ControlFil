<script lang="ts">
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import { FirebaseError } from 'firebase/app';
	import { signOut } from 'firebase/auth';
	import { onMount } from 'svelte';
	import AppShell from '#lib/components/AppShell.svelte';
	import {
		observeFirebaseAccess,
		rememberGuest,
		remembersGuest,
		signInWithGoogle,
		type FirebaseAccess
	} from '#lib/firebase/access.js';
	import { connectEmulators } from '#lib/firebase/emulators.js';
	import { setAccessContext } from './access-context';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();
	let status = $state<FirebaseAccess>('loading');
	let busy = $state(false);
	let message = $state('');
	let guestSelected = $state(false);
	const welcome = $derived(page.route.id === '/firebase/acceso');
	const openingCatalog = $derived(
		status === 'administrator' || (status === 'guest' && guestSelected)
	);

	onMount(() => {
		guestSelected = remembersGuest();
		const { auth, db } = connectEmulators();
		return observeFirebaseAccess(auth, db, (access) => (status = access));
	});

	$effect(() => {
		if (welcome && openingCatalog && !busy && !message) {
			void goto('/firebase/catalogo', { replace: true }).catch(() => {
				message = 'No se pudo abrir el catálogo. Inténtalo de nuevo.';
			});
		}
	});

	async function signIn() {
		busy = true;
		message = '';
		try {
			await signInWithGoogle(connectEmulators().auth);
		} catch (error) {
			if (error instanceof FirebaseError && error.code === 'auth/popup-closed-by-user') return;
			message =
				error instanceof FirebaseError && error.code === 'auth/popup-blocked'
					? 'El navegador bloqueó la ventana de Google. Permite las ventanas emergentes e inténtalo de nuevo.'
					: 'No se pudo iniciar sesión con Google. Inténtalo de nuevo o explora como invitado.';
		} finally {
			busy = false;
		}
	}

	async function selectMode(asGuest: boolean) {
		busy = true;
		message = '';
		try {
			await signOut(connectEmulators().auth);
			guestSelected = asGuest;
			rememberGuest(asGuest);
			await goto(asGuest ? '/firebase/catalogo' : '/firebase/acceso');
		} catch {
			message = 'No se pudo cambiar el modo de acceso. Inténtalo de nuevo.';
		} finally {
			busy = false;
		}
	}

	setAccessContext({
		get status() {
			return status;
		},
		get busy() {
			return busy;
		},
		get message() {
			return message;
		},
		get openingCatalog() {
			return openingCatalog;
		},
		signIn,
		explore: () => selectMode(true)
	});
</script>

<AppShell home={welcome ? '/firebase/acceso' : '/firebase/catalogo'}>
	{#snippet navigation()}
		{#if !welcome && status !== 'loading'}
			{#if status === 'administrator'}
				<a href="/firebase/admin/filamentos/nuevo">Nuevo filamento</a>
				<a href="/firebase/admin/configuracion">Configuración</a>
				<button class="text-button" disabled={busy} onclick={() => selectMode(false)}>
					Cerrar sesión
				</button>
			{:else}
				<button class="text-button" disabled={busy} onclick={() => selectMode(false)}>
					{status === 'guest' && !guestSelected ? 'Iniciar sesión' : 'Cambiar modo de acceso'}
				</button>
			{/if}
		{/if}
	{/snippet}
	{#if !welcome && message}<p class="notice" role="alert">{message}</p>{/if}
	{@render children()}
</AppShell>
