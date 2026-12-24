<script lang="ts">
	import { onDestroy, onMount, tick, untrack } from 'svelte';
	import { ChevronLeft, ChevronRight } from '@lucide/svelte';
	import {
		resolveRestoredCarouselIndex,
		saveCarouselPosition
	} from '#lib/catalog/carousel-position.js';
	import type { Filament } from '#lib/catalog/search.js';
	import { playCarouselClick, triggerCarouselHaptic, unlockCarouselAudio } from '#lib/feedback.js';

	let {
		items,
		scopeKey = '/',
		onSelect
	}: {
		items: Filament[];
		scopeKey?: string;
		onSelect: (item: Filament) => void;
	} = $props();

	const initialIndex = untrack(() => resolveRestoredCarouselIndex(scopeKey, items));
	let track = $state<HTMLDivElement>();
	let prevButton = $state<HTMLButtonElement>();
	let nextButton = $state<HTMLButtonElement>();
	let activeIndex = $state(initialIndex);
	let announcement = $state('');
	let useScrollDrivenFallback = $state(false);

	let pendingTarget: number | null = null;
	let pendingRequestedAt = 0;
	let lastAnnouncedIndex = initialIndex;
	let rafId = 0;
	let restoreRafId = 0;
	let suppressRafId = 0;
	let settleTimer: ReturnType<typeof setTimeout> | undefined;
	let supportsScrollEnd = false;
	let reducedMotion = false;
	let hasInitialized = false;
	let userInteracted = false;
	let suppressingScrollSync = false;
	let previousListKey = '';
	let previousScopeKey = '';

	const listKey = $derived(items.map((item) => item.code).join(','));

	function persistActive(index: number) {
		const current = items[index];
		if (current) saveCarouselPosition(scopeKey, current.code, index);
	}

	function jumpToIndexSilently(index: number) {
		if (!track) return;
		const slide = slides()[index];
		if (!slide) return;
		suppressingScrollSync = true;
		if (suppressRafId) cancelAnimationFrame(suppressRafId);
		const prevBehavior = track.style.scrollBehavior;
		const prevSnap = track.style.scrollSnapType;
		track.style.scrollBehavior = 'auto';
		track.style.scrollSnapType = 'none';
		track.scrollLeft = Math.max(0, slideCenterOffset(slide));
		void track.offsetWidth;
		track.style.scrollSnapType = prevSnap;
		track.style.scrollBehavior = prevBehavior;
		updateFallbackDepth(index);
		suppressRafId = requestAnimationFrame(() => {
			suppressRafId = 0;
			suppressingScrollSync = false;
		});
	}

	function prefersReducedMotion(): boolean {
		return (
			typeof window !== 'undefined' &&
			typeof window.matchMedia === 'function' &&
			window.matchMedia('(prefers-reduced-motion: reduce)').matches
		);
	}

	function slides(): HTMLElement[] {
		if (!track) return [];
		return Array.from(track.children).filter(
			(node): node is HTMLElement => node instanceof HTMLElement
		);
	}

	function slideCenterOffset(slide: HTMLElement): number {
		if (!track) return 0;
		return slide.offsetLeft + slide.offsetWidth / 2 - track.clientWidth / 2;
	}

	function findNearestIndex(): number {
		const elements = slides();
		if (!track || elements.length <= 1) return 0;
		const center = track.scrollLeft + track.clientWidth / 2;
		const first = elements[0];
		const second = elements[1];
		const stride = Math.max(1, second.offsetLeft - first.offsetLeft);
		const approx = Math.max(
			0,
			Math.min(elements.length - 1, Math.round(track.scrollLeft / stride))
		);

		let bestIndex = approx;
		let bestDistance = Infinity;
		const start = Math.max(0, approx - 2);
		const end = Math.min(elements.length - 1, approx + 2);
		for (let i = start; i <= end; i++) {
			const el = elements[i];
			const elCenter = el.offsetLeft + el.offsetWidth / 2;
			const distance = Math.abs(elCenter - center);
			if (distance < bestDistance) {
				bestDistance = distance;
				bestIndex = i;
			}
		}
		return bestIndex;
	}

	function updateFallbackDepth(centerIndex: number): void {
		if (!useScrollDrivenFallback || !track || reducedMotion) return;
		const elements = slides();
		if (!elements.length) return;
		const viewportCenter = track.scrollLeft + track.clientWidth / 2;
		const span = Math.max(1, track.clientWidth * 0.72);
		const start = Math.max(0, centerIndex - 2);
		const end = Math.min(elements.length - 1, centerIndex + 2);

		for (let i = start; i <= end; i++) {
			const slide = elements[i];
			const card = slide.firstElementChild;
			if (!(card instanceof HTMLElement)) continue;
			const slideCenter = slide.offsetLeft + slide.offsetWidth / 2;
			const ratio = Math.min(1, Math.abs(slideCenter - viewportCenter) / span);
			const scale = 1 - ratio * 0.095;
			const opacity = 1 - ratio * 0.36;
			card.style.transform = `scale(${scale.toFixed(4)})`;
			card.style.opacity = opacity.toFixed(3);
		}
	}

	function syncScrollPosition() {
		rafId = 0;
		if (!track || suppressingScrollSync) return;
		const nearest = findNearestIndex();
		updateFallbackDepth(nearest);

		if (pendingTarget !== null) return;
		if (nearest !== activeIndex) {
			activeIndex = nearest;
			persistActive(nearest);
			playCarouselClick();
			triggerCarouselHaptic(false);
		}
	}

	function handleScroll() {
		if (suppressingScrollSync) return;
		if (!rafId) {
			rafId = requestAnimationFrame(syncScrollPosition);
		}
		if (!supportsScrollEnd) {
			clearTimeout(settleTimer);
			settleTimer = setTimeout(handleSettle, 120);
		}
	}

	function handleSettle() {
		clearTimeout(settleTimer);
		if (!track || !items.length || suppressingScrollSync) return;
		const settled = findNearestIndex();
		if (
			pendingTarget !== null &&
			settled !== pendingTarget &&
			Date.now() - pendingRequestedAt < 150
		) {
			return;
		}
		pendingTarget = null;

		if (settled !== activeIndex) {
			activeIndex = settled;
		}
		persistActive(settled);
		updateFallbackDepth(settled);

		if (settled !== lastAnnouncedIndex) {
			lastAnnouncedIndex = settled;
			const current = items[settled];
			if (current) {
				announcement = `Muestra ${settled + 1} de ${items.length}: ${current.colorName}`;
			}
		}
	}

	function handleSnapChange(event: Event) {
		const snapTarget = (event as Event & { snapTargetInline?: Element | null }).snapTargetInline;
		if (!(snapTarget instanceof HTMLElement)) return;
		const idx = slides().indexOf(snapTarget);
		if (idx >= 0 && idx !== activeIndex) {
			activeIndex = idx;
			persistActive(idx);
			playCarouselClick();
			triggerCarouselHaptic(false);
		}
	}

	function scrollToIndex(target: number, options?: { silent?: boolean; discreteHaptic?: boolean }) {
		if (!track || !items.length) return;
		const clamped = Math.max(0, Math.min(items.length - 1, target));
		const slide = slides()[clamped];
		if (!slide) return;

		if (!options?.silent) {
			unlockCarouselAudio();
			if (clamped !== activeIndex) {
				playCarouselClick();
				triggerCarouselHaptic(Boolean(options?.discreteHaptic));
			}
		}

		pendingTarget = clamped;
		pendingRequestedAt = Date.now();
		activeIndex = clamped;
		persistActive(clamped);
		track.scrollTo({
			left: Math.max(0, slideCenterOffset(slide)),
			behavior: options?.silent || prefersReducedMotion() ? 'instant' : 'smooth'
		});

		if (options?.silent || prefersReducedMotion()) {
			pendingTarget = null;
			updateFallbackDepth(clamped);
		}
	}

	function step(delta: -1 | 1) {
		userInteracted = true;
		const base = pendingTarget ?? activeIndex;
		const target = Math.max(0, Math.min(items.length - 1, base + delta));
		if (target === base) return;

		const movingFromPrev = delta === -1 && document.activeElement === prevButton;
		const movingFromNext = delta === 1 && document.activeElement === nextButton;

		scrollToIndex(target, { discreteHaptic: true });

		if (movingFromPrev && target === 0) {
			void tick().then(() => nextButton?.focus());
		} else if (movingFromNext && target === items.length - 1) {
			void tick().then(() => prevButton?.focus());
		}
	}

	function handleCardClick(item: Filament, index: number) {
		userInteracted = true;
		unlockCarouselAudio();
		if (index !== activeIndex) {
			scrollToIndex(index, { discreteHaptic: true });
			return;
		}
		persistActive(index);
		triggerCarouselHaptic(true);
		onSelect(item);
	}

	onMount(() => {
		supportsScrollEnd = typeof window !== 'undefined' && 'onscrollend' in window;
		reducedMotion = prefersReducedMotion();
		const supportsScrollDriven =
			typeof CSS !== 'undefined' &&
			typeof CSS.supports === 'function' &&
			CSS.supports('(animation-timeline: view()) and (animation-range: entry)');
		useScrollDrivenFallback = !supportsScrollDriven && !reducedMotion;

		previousListKey = listKey;
		previousScopeKey = scopeKey;
		hasInitialized = true;

		if (activeIndex > 0) {
			jumpToIndexSilently(activeIndex);
			// Re-verify centering after initial layout/fonts settle on iOS Safari.
			restoreRafId = requestAnimationFrame(() => {
				if (!userInteracted) jumpToIndexSilently(activeIndex);
			});
		} else {
			updateFallbackDepth(0);
		}
		persistActive(activeIndex);

		const trackEl = track;
		const supportsSnapChange =
			typeof HTMLElement !== 'undefined' && 'onscrollsnapchange' in HTMLElement.prototype;
		if (trackEl) {
			if (supportsScrollEnd) trackEl.addEventListener('scrollend', handleSettle);
			if (supportsSnapChange) trackEl.addEventListener('scrollsnapchange', handleSnapChange);
		}

		const onResize = () => updateFallbackDepth(activeIndex);
		window.addEventListener('resize', onResize, { passive: true });
		return () => {
			window.removeEventListener('resize', onResize);
			if (trackEl) {
				if (supportsScrollEnd) trackEl.removeEventListener('scrollend', handleSettle);
				if (supportsSnapChange) trackEl.removeEventListener('scrollsnapchange', handleSnapChange);
			}
		};
	});

	$effect(() => {
		const nextKey = listKey;
		const nextScope = scopeKey;
		if (!hasInitialized || (nextKey === previousListKey && nextScope === previousScopeKey)) return;
		previousListKey = nextKey;
		previousScopeKey = nextScope;
		const restored = resolveRestoredCarouselIndex(nextScope, items);
		activeIndex = restored;
		pendingTarget = null;
		lastAnnouncedIndex = restored;
		announcement = '';
		persistActive(restored);
		void tick().then(() => {
			if (track) {
				jumpToIndexSilently(restored);
			}
		});
	});

	onDestroy(() => {
		if (rafId) cancelAnimationFrame(rafId);
		if (restoreRafId) cancelAnimationFrame(restoreRafId);
		if (suppressRafId) cancelAnimationFrame(suppressRafId);
		clearTimeout(settleTimer);
	});

	const progressRatio = $derived(items.length > 0 ? (activeIndex + 1) / items.length : 0);
</script>

<section class="filament-carousel" aria-roledescription="carousel" aria-label="Filamentos">
	<div
		bind:this={track}
		class="carousel-track"
		role="group"
		aria-label="Muestras de filamento"
		onpointerdown={() => {
			userInteracted = true;
			unlockCarouselAudio();
		}}
		ontouchstart={() => {
			userInteracted = true;
			unlockCarouselAudio();
		}}
		onscroll={handleScroll}
	>
		{#each items as item, index (item.code)}
			<div
				class="carousel-slide"
				role="group"
				aria-roledescription="slide"
				aria-label={`${index + 1} de ${items.length}`}
			>
				<button
					type="button"
					class="carousel-card"
					data-active={index === activeIndex}
					aria-label={`Ver ${item.colorName}, ${item.code}`}
					onclick={() => handleCardClick(item, index)}
				>
					<span class="carousel-swatch" style:background-color={item.hexColor}></span>
					<div class="carousel-card-info">
						<div class="carousel-card-meta">
							<p class="mono card-code">{item.code}</p>
							{#if !item.available}<span class="unavailable">No disponible</span>{/if}
						</div>
						<h2 class="carousel-card-name">{item.colorName}</h2>
						<p class="carousel-card-brand">{item.manufacturer} · {item.material}</p>
					</div>
				</button>
			</div>
		{/each}
	</div>

	<p class="sr-only" role="status" aria-live="polite">{announcement}</p>

	{#if items.length > 1}
		<div class="carousel-footer">
			<button
				bind:this={prevButton}
				type="button"
				class="carousel-nav"
				aria-label="Filamento anterior"
				disabled={activeIndex <= 0}
				onclick={() => step(-1)}
			>
				<ChevronLeft size={20} aria-hidden="true" />
			</button>

			<div class="carousel-status" aria-hidden="true">
				<span class="mono carousel-counter">{activeIndex + 1} / {items.length}</span>
				<div class="carousel-progress">
					<span style:transform={`scaleX(${progressRatio})`}></span>
				</div>
			</div>

			<button
				bind:this={nextButton}
				type="button"
				class="carousel-nav"
				aria-label="Filamento siguiente"
				disabled={activeIndex >= items.length - 1}
				onclick={() => step(1)}
			>
				<ChevronRight size={20} aria-hidden="true" />
			</button>
		</div>
	{:else if items.length === 1}
		<div class="carousel-footer single" aria-hidden="true">
			<span class="mono carousel-counter">1 / 1</span>
		</div>
	{/if}
</section>

<style>
	.filament-carousel {
		--slide-width: min(78vw, 310px);
		margin-inline: -20px;
		overflow-x: clip;
	}
	:global(.catalog-page:has(.catalog-create)) .filament-carousel {
		margin-inline-end: calc(-20px - var(--create-clearance, 0px));
	}
	.carousel-track {
		display: flex;
		align-items: stretch;
		gap: 12px;
		overflow-x: auto;
		scroll-snap-type: x mandatory;
		overscroll-behavior-x: contain;
		padding: 6px calc(50% - var(--slide-width) / 2) 18px;
		scrollbar-width: none;
		-webkit-overflow-scrolling: touch;
		touch-action: pan-x pan-y;
	}
	.carousel-track::-webkit-scrollbar {
		display: none;
	}
	.carousel-track:focus-visible {
		outline: 3px solid var(--focus);
		outline-offset: -3px;
	}
	.carousel-slide {
		flex: 0 0 var(--slide-width);
		scroll-snap-align: center;
		scroll-snap-stop: normal;
		display: flex;
	}
	.carousel-card {
		display: flex;
		flex-direction: column;
		width: 100%;
		padding: 0;
		text-align: left;
		background: var(--surface-raised);
		border: 1px solid var(--border);
		border-radius: 12px;
		overflow: hidden;
		box-shadow: 0 10px 26px -14px var(--shadow);
		touch-action: manipulation;
		transform-origin: center center;
	}
	.carousel-card:focus-visible {
		outline: 3px solid var(--focus);
		outline-offset: 3px;
	}
	.carousel-swatch {
		display: block;
		width: 100%;
		height: clamp(230px, 41dvh, 330px);
		border-bottom: 1px solid var(--divider);
		flex-shrink: 0;
	}
	.carousel-card-info {
		padding: 16px 18px 18px;
		display: flex;
		flex-direction: column;
		gap: 4px;
		overflow-wrap: anywhere;
	}
	.carousel-card-meta {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 8px;
		min-height: 22px;
	}
	.carousel-card-meta .card-code {
		margin: 0;
		font-size: 12px;
		letter-spacing: 0.35px;
		color: var(--muted);
	}
	.carousel-card-name {
		margin: 2px 0 0;
		font-size: 22px;
		line-height: 1.18;
		letter-spacing: -0.4px;
		font-weight: 700;
	}
	.carousel-card-brand {
		margin: 2px 0 0;
		font-size: 14px;
		line-height: 1.4;
		color: var(--muted);
	}
	.carousel-footer {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 14px;
		max-width: var(--slide-width);
		margin: 4px auto 12px;
		padding: 0 4px;
	}
	.carousel-footer.single {
		justify-content: center;
	}
	.carousel-nav {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		width: 44px;
		height: 44px;
		border: 1px solid var(--border);
		border-radius: 50%;
		background: var(--surface-raised);
		color: var(--text);
		flex-shrink: 0;
		touch-action: manipulation;
	}
	.carousel-nav:hover:not(:disabled) {
		background: var(--soft);
	}
	.carousel-nav:disabled {
		opacity: 0.35;
	}
	.carousel-status {
		flex: 1;
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 7px;
		min-width: 0;
	}
	.carousel-counter {
		font-size: 12px;
		color: var(--muted);
		font-variant-numeric: tabular-nums;
	}
	.carousel-progress {
		width: 100%;
		max-width: 140px;
		height: 3px;
		border-radius: 999px;
		background: var(--divider);
		overflow: hidden;
	}
	.carousel-progress > span {
		display: block;
		width: 100%;
		height: 100%;
		background: var(--text);
		transform-origin: left center;
		transition: transform 160ms ease-out;
	}

	@keyframes carousel-peek-depth {
		0% {
			transform: scale(0.905);
			opacity: 0.64;
		}
		50% {
			transform: scale(1);
			opacity: 1;
		}
		100% {
			transform: scale(0.905);
			opacity: 0.64;
		}
	}

	@media (prefers-reduced-motion: no-preference) {
		.carousel-track {
			scroll-behavior: smooth;
		}
		@supports ((animation-timeline: view()) and (animation-range: entry)) {
			.carousel-card {
				animation: carousel-peek-depth auto linear both;
				animation-timeline: view(inline);
			}
		}
		@supports not ((animation-timeline: view()) and (animation-range: entry)) {
			.carousel-card[data-active='false'] {
				transform: scale(0.905);
				opacity: 0.64;
			}
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.carousel-progress > span {
			transition: none;
		}
	}
</style>
