<script lang="ts">
	import FirebaseFilamentEditor from '#lib/components/FirebaseFilamentEditor.svelte';

	let { params }: { params: { code: string } } = $props();
</script>

{#key params.code}<FirebaseFilamentEditor code={params.code} />{/key}
