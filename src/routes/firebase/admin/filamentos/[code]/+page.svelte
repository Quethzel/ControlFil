<script lang="ts">
	import FirebaseFilamentEditor from '#lib/components/FirebaseFilamentEditor.svelte';
	import type { PageProps } from './$types';

	let { params }: PageProps = $props();
</script>

{#key params.code}<FirebaseFilamentEditor code={params.code} />{/key}
