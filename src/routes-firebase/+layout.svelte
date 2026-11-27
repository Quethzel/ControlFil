<script lang="ts">
	import { beforeNavigate, goto } from '$app/navigation';
	import { page } from '$app/state';
	import { FirebaseError } from 'firebase/app';
	import { signOut } from 'firebase/auth';
	import { onMount, type Snippet } from 'svelte';
	import AppShell from '#lib/components/AppShell.svelte';
	import favicon from '#lib/assets/favicon.svg';
	import '#lib/styles/app.css';
	import {
		observeFirebaseAccess,
		rememberGuest,
		remembersGuest,
		signInWithGoogle,
		type FirebaseAccess
	} from '#lib/firebase/access.js';
	import { getFirebaseClient } from '#lib/firebase/client.js';
	import { setAccessContext } from './access-context';

	let { children }: { children: Snippet } = $props();
	let status = $state<FirebaseAccess>('loading');
	let busy = $state(false);
	let message = $state('');
	let guestSelected = $state(false);
	let catalogVisited = $state(false);
	let offline = $state(false);
	const accessPage = $derived(page.url.pathname === '/acceso');
	const welcome = $derived(
		accessPage ||
			(page.route.id === '/' &&
				!catalogVisited &&
				!page.url.search &&
				!guestSelected &&
				status !== 'administrator')
	);

	beforeNavigate(({ from, to }) => {
		if (
			to?.route.id === '/' &&
			(from?.route.id === '/filamentos/[code]' || (from?.route.id === '/' && from.url.search))
		) {
			catalogVisited = true;
		}
	});

	onMount(() => {
		updateConnection();
		guestSelected = remembersGuest();
		const { auth, db } = getFirebaseClient();
		return observeFirebaseAccess(auth, db, (access) => (status = access));
	});

	$effect(() => {
		if (accessPage && status === 'administrator' && !busy && !message) {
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

	async function selectMode(asGuest: boolean) {
		busy = true;
		message = '';
		try {
			await signOut(getFirebaseClient().auth);
			guestSelected = asGuest;
			catalogVisited = false;
			rememberGuest(asGuest);
			await goto(asGuest ? '/' : '/acceso');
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
		get welcome() {
			return welcome;
		},
		signIn,
		explore: () => selectMode(true)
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
		{#if !welcome && status !== 'loading'}
			{#if status === 'administrator'}
				<a href="/admin/filamentos/nuevo">Nuevo filamento</a>
				<a href="/admin/configuracion">Configuración</a>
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
	{#if offline}<p class="notice" role="status">
			Sin conexión. Vuelve a conectarte para consultar datos actualizados o hacer cambios.
		</p>{/if}
	{#if !welcome && message}<p class="notice" role="alert">{message}</p>{/if}
	{@render children()}
</AppShell>
