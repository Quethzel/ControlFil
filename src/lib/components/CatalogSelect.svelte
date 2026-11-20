<script lang="ts">
	import { untrack, tick } from 'svelte';
	import { ChevronDown, Plus, Check, X } from '@lucide/svelte';
	let {
		label,
		name,
		options,
		value = $bindable(''),
		error,
		disabled = false,
		context = ''
	}: {
		label: string;
		name: string;
		options: { id: number; name: string }[];
		value?: string;
		error?: string;
		disabled?: boolean;
		context?: string;
	} = $props();
	const uid = $props.id();
	const normalize = (s: string) => s.normalize('NFC').trim().toLocaleLowerCase('es');
	const display = (v: string) =>
		v.startsWith('new:') ? v.slice(4) : options.find((o) => String(o.id) === v)?.name || '';
	let text = $state(untrack(() => display(value))),
		open = $state(false),
		active = $state(-1),
		input: HTMLInputElement;
	const exact = $derived(options.find((o) => normalize(o.name) === normalize(text)));
	const matches = $derived(options.filter((o) => normalize(o.name).includes(normalize(text))));
	const canCreate = $derived(!!text.trim() && !exact && text.trim().length <= 200);
	const choices = $derived([
		...matches.map((o) => ({ value: String(o.id), name: o.name, new: false })),
		...(canCreate
			? [{ value: 'new:' + text.trim().normalize('NFC'), name: text.trim(), new: true }]
			: [])
	]);
	const pending = $derived(value.startsWith('new:'));
	const helpId = uid + '-help',
		errorId = uid + '-error';
	let previous = $state(untrack(() => value));
	$effect(() => {
		if (value !== previous) {
			previous = value;
			text = display(value);
			active = -1;
		}
	});
	$effect(() => {
		input?.setCustomValidity(
			value ? '' : 'Selecciona una opción o elige Crear para proponer un valor nuevo.'
		);
	});
	function type(next: string) {
		text = next;
		const found = options.find((o) => normalize(o.name) === normalize(next));
		value = found ? String(found.id) : '';
		previous = value;
		open = true;
		active = -1;
	}
	function choose(index: number, focus = true) {
		const choice = choices[index];
		if (!choice) return;
		value = choice.value;
		previous = value;
		text = choice.name;
		open = false;
		active = -1;
		input?.dispatchEvent(new Event('change', { bubbles: true }));
		if (focus) input?.focus();
	}
	async function keyboard(e: KeyboardEvent) {
		if (e.key === 'Escape') {
			open = false;
			active = -1;
			e.preventDefault();
			e.stopPropagation();
		} else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
			e.preventDefault();
			open = true;
			const n = choices.length;
			if (n)
				active =
					active < 0
						? e.key === 'ArrowDown'
							? 0
							: n - 1
						: (active + (e.key === 'ArrowDown' ? 1 : -1) + n) % n;
			await tick();
			document.getElementById(uid + '-option-' + active)?.scrollIntoView({ block: 'nearest' });
		} else if (e.key === 'Enter' && open) {
			e.preventDefault();
			choose(
				active >= 0
					? active
					: exact
						? choices.findIndex((c) => c.value === String(exact.id))
						: choices.length - 1
			);
		} else if (e.key === 'Tab') {
			if (open) {
				const index =
					active >= 0
						? active
						: exact
							? choices.findIndex((c) => c.value === String(exact.id))
							: canCreate
								? choices.length - 1
								: -1;
				if (index >= 0) {
					e.preventDefault();
					choose(index, false);
					await tick();
					const controls = Array.from(
						document.querySelectorAll<HTMLElement>(
							'a[href],button,input,select,textarea,[tabindex]'
						)
					).filter(
						(el) => el.tabIndex >= 0 && !el.matches(':disabled') && el.getClientRects().length > 0
					);
					const next = controls[controls.indexOf(input) + (e.shiftKey ? -1 : 1)];
					next?.focus();
				}
			}
			open = false;
		}
	}
	function leave(e: FocusEvent) {
		if (!(e.currentTarget as HTMLElement).contains(e.relatedTarget as Node)) open = false;
	}
</script>

<div class="catalog-combobox" onfocusout={leave}>
	<label for={uid}>{label}</label>
	<div class="combobox-control">
		<input
			id={uid}
			bind:this={input}
			type="text"
			role="combobox"
			aria-autocomplete="list"
			aria-expanded={open && !disabled}
			aria-controls={uid + '-list'}
			aria-activedescendant={open && active >= 0 ? uid + '-option-' + active : undefined}
			aria-invalid={!!error}
			aria-describedby={error ? errorId : pending || disabled ? helpId : undefined}
			autocomplete="off"
			placeholder={disabled ? 'Primero elige un fabricante' : 'Buscar o crear…'}
			{disabled}
			required
			maxlength="200"
			value={text}
			oninput={(e) => type(e.currentTarget.value)}
			onfocus={() => {
				open = true;
				active = -1;
			}}
			onkeydown={keyboard}
		/>
		{#if text && !disabled}<button
				type="button"
				class="combobox-clear"
				tabindex="-1"
				aria-label={`Borrar ${label.toLowerCase()}`}
				onpointerdown={(e) => e.preventDefault()}
				onclick={() => {
					type('');
					input.focus();
				}}><X size={16} /></button
			>{:else}<ChevronDown class="combobox-chevron" size={16} />{/if}
	</div>
	<input type="hidden" {name} value={disabled ? '' : value} />
	{#if open && !disabled}<div
			id={uid + '-list'}
			class="combobox-options"
			role="listbox"
			aria-label={`Opciones de ${label.toLowerCase()}`}
		>
			{#each choices as choice, i (choice.value)}<button
					type="button"
					tabindex="-1"
					role="option"
					id={uid + '-option-' + i}
					aria-selected={value === choice.value}
					class:highlighted={active === i}
					class:create-option={choice.new}
					onpointerdown={(e) => e.preventDefault()}
					onclick={() => choose(i)}
				>
					{#if choice.new}<Plus size={15} /><span>Crear {label.toLowerCase()} “{choice.name}”</span
						>{:else}<span>{choice.name}</span>{#if value === choice.value}<Check
								size={15}
							/>{/if}{/if}
				</button>{/each}
			{#if !choices.length}<p>Escribe un nombre para buscar o crear.</p>{/if}
		</div>{/if}
	{#if pending}<p id={helpId} class="pending-catalog" aria-live="polite">
			<span class="new-badge">Nuevo</span><span
				>Se creará {label === 'Familia' ? 'la' : 'el'}
				{label.toLowerCase()} “{value.slice(4)}”{context ? ` en “${context}”` : ''} al guardar.</span
			>
		</p>{:else if disabled}<p id={helpId} class="muted">
			Elige o propone primero el fabricante.
		</p>{/if}
	{#if error}<span id={errorId} class="form-error" role="alert">{error}</span>{/if}
</div>
