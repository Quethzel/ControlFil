<script lang="ts">
	let {
		item,
		dialog = $bindable(),
		action,
		remove,
		pending = false,
		message = ''
	}: {
		item: { colorName: string; code: string };
		dialog?: HTMLDialogElement;
		action?: string;
		remove?: () => void;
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
		<form
			method="POST"
			{action}
			onsubmit={remove
				? (event) => {
						event.preventDefault();
						if (!pending) remove?.();
					}
				: undefined}
		>
			<input type="hidden" name="confirmCode" value={item.code} />
			<button class="outline-button delete-button" disabled={pending}
				>Eliminar definitivamente</button
			>
		</form>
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
