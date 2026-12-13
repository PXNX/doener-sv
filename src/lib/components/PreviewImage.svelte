<!-- src/lib/components/PreviewImage.svelte -->
<script lang="ts">
	import FluentEmojiStuffedFlatbread from '~icons/fluent-emoji/stuffed-flatbread';
	import FluentImage24Regular from '~icons/fluent/image-24-regular';

	interface Props {
		src: string | null | undefined;
		alt: string;
		class?: string;
		priority?: boolean;
	}

	let { src, alt, class: className = '', priority = false }: Props = $props();

	let loaded = $state(false);
	let error = $state(false);
	let img: HTMLImageElement | undefined = $state();

	// Single effect for cache check - runs once when img is bound
	$effect(() => {
		if (img?.complete && img.naturalHeight > 0) {
			loaded = true;
		}
	});

	// Reset on src change
	$effect(() => {
		void src;
		loaded = false;
		error = false;
	});

	const shouldShow = $derived(!!src && !error);
</script>

<div class="relative overflow-hidden rounded-2xl {className}">
	{#if shouldShow}
		<img
			bind:this={img}
			{src}
			{alt}
			width="1024"
			height="1024"
			loading={priority ? 'eager' : 'lazy'}
			fetchpriority={priority ? 'high' : 'auto'}
			decoding="async"
			class="size-full object-cover transition-opacity duration-300 {loaded
				? 'opacity-100'
				: 'opacity-0'}"
			onload={() => (loaded = true)}
			onerror={() => (error = true)}
		/>
		{#if !loaded}
			<div
				class="absolute inset-0 flex items-center justify-center bg-linear-to-br from-orange-500/20 to-red-500/20 backdrop-blur-sm"
			>
				<FluentImage24Regular class="size-12 animate-pulse" />
			</div>
		{/if}
	{:else}
		<div
			class="flex size-full items-center justify-center bg-linear-to-br
			
		 from-orange-400 to-red-500
			
			
			"
		>
			<FluentEmojiStuffedFlatbread class="size-10" />
		</div>
	{/if}
</div>
