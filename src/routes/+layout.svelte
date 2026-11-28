<script lang="ts">
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import { FirebaseError } from 'firebase/app';
	import { signOut, type User } from 'firebase/auth';
	import { onMount, type Snippet } from 'svelte';
	import AccountNavigation from '#lib/components/AccountNavigation.svelte';
	import AppShell from '#lib/components/AppShell.svelte';
	import favicon from '#lib/assets/favicon.svg';
	import '#lib/styles/app.css';
	import {
		observeFirebaseAccess,
		signInWithGoogle,
		type FirebaseAccess
	} from '#lib/firebase/access.js';
	import { getFirebaseClient } from '#lib/firebase/client.js';
	import { setAccessContext } from './access-context';

	let { children }: { children: Snippet } = $props();
	let session = $state<{ status: FirebaseAccess; user?: User }>({ status: 'loading' });
	let busy = $state(false);
	let message = $state('');
	let offline = $state(false);
	const accessPage = $derived(page.route.id === '/acceso');

	onMount(() => {
		updateConnection();
		const { auth, db } = getFirebaseClient();
		return observeFirebaseAccess(auth, db, (status, user) => (session = { status, user }));
	});

	$effect(() => {
		if (accessPage && session.status === 'administrator' && !busy && !message) {
			void goto('/', { replace: true }).catch(() => {
				message = 'No se pudo abrir el catálogo. Inténtalo de nuevo.';
			});
		}
	});

	function updateConnection() {
		offline = !navigator.onLine;
	}

	async function signIn() {
		busy = true;
		message = '';
		try {
			await signInWithGoogle(getFirebaseClient().auth);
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

	async function returnToCatalog() {
		busy = true;
		message = '';
		try {
			await signOut(getFirebaseClient().auth);
			await goto('/');
		} catch {
			message = 'No se pudo volver al catálogo. Inténtalo de nuevo.';
		} finally {
			busy = false;
		}
	}

	setAccessContext({
		get status() {
			return session.status;
		},
		get user() {
			return session.user;
		},
		get busy() {
			return busy;
		},
		get message() {
			return message;
		},
		signIn,
		explore: returnToCatalog
	});
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
	<link rel="manifest" href="/manifest.webmanifest" />
	<link rel="apple-touch-icon" href="/icons/filbase-192.png" />
	<meta name="theme-color" content="#202323" />
</svelte:head>
<svelte:window ononline={updateConnection} onoffline={updateConnection} />

<AppShell>
	{#snippet navigation()}
		{#if !accessPage}
			{#if session.status === 'administrator'}
				<a href="/admin/filamentos/nuevo">Nuevo filamento</a>
			{/if}
			<AccountNavigation user={session.user} {busy} signOut={returnToCatalog} />
		{/if}
	{/snippet}
	{#if offline}<p class="notice" role="status">
			Sin conexión. Vuelve a conectarte para consultar datos actualizados o hacer cambios.
		</p>{/if}
	{#if !accessPage && message}<p class="notice" role="alert">{message}</p>{/if}
	{@render children()}
</AppShell>
