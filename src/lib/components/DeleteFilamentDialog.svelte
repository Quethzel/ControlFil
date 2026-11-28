<script lang="ts">
	let {
		item,
		dialog = $bindable(),
		remove,
		pending = false,
		message = ''
	}: {
		item: { colorName: string; code: string };
		dialog?: HTMLDialogElement;
		remove: () => void;
		pending?: boolean;
		message?: string;
	} = $props();
</script>

<dialog
	bind:this={dialog}
	aria-labelledby="delete-title"
	aria-describedby="delete-description"
	oncancel={(event) => {
		if (pending) event.preventDefault();
	}}
>
	<h2 id="delete-title">Eliminar filamento</h2>
	<p id="delete-description">
		Se eliminará definitivamente <strong>{item.colorName}</strong> ({item.code}).
	</p>
	{#if message}<p class="form-error" role="alert">{message}</p>{/if}
	<div class="delete-actions">
		<form method="dialog"><button class="outline-button" disabled={pending}>Cancelar</button></form>
		<button type="button" class="outline-button delete-button" disabled={pending} onclick={remove}
			>Eliminar definitivamente</button
		>
	</div>
</dialog>

<style>
	.delete-actions {
		display: flex;
		flex-wrap: wrap;
		gap: 10px;
	}
	dialog {
		width: min(440px, calc(100% - 32px));
		padding: 24px;
		border: 1px solid var(--border);
		border-radius: 4px;
	}
	dialog h2 {
		font-size: 22px;
	}
	.delete-button {
		color: var(--danger);
	}
</style>
