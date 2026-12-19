<script lang="ts">
	import { beforeNavigate, goto } from '$app/navigation';
	import { superForm } from 'sveltekit-superforms';
	import { valibotClient } from 'sveltekit-superforms/adapters/valibot';
	import { createDoenerSchema } from './schema';
	import BackButton from '#lib/components/BackButton.svelte';
	import LocationPicker from '#lib/components/maps/LocationPicker.svelte';
	import FluentEmojiStuffedFlatbread from '~icons/fluent-emoji/stuffed-flatbread';
	import FluentCheckmark20Filled from '~icons/fluent/checkmark-20-filled';
	import FluentImage20Filled from '~icons/fluent/image-20-filled';
	import FluentLocation20Filled from '~icons/fluent/location-20-filled';

	let { data } = $props();

	// svelte-ignore state_referenced_locally
	const { form, errors, message, enhance, submitting, tainted } = superForm(data.form, {
		validators: valibotClient(createDoenerSchema),
		multipleSubmits: 'prevent',
		clearOnSubmit: 'none',
		taintedMessage: null,
		onUpdated: ({ form: result }) => {
			if (result.valid) {
				allowNavigation = true;
				void goto(`/doener/${data.restaurant.id}`);
			}
		},
	});

	let previewUrl = $state<string | null>(null);
	let dragActive = $state(false);
	let fileInput: HTMLInputElement | undefined = $state();
	let allowNavigation = $state(false);

	// Any edited field counts, not just a new photo.
	const hasChanges = $derived(
		Object.keys($tainted ?? {}).length > 0 || $form.doenerImage !== undefined,
	);

	beforeNavigate((navigation) => {
		if (hasChanges && !allowNavigation && !$submitting) {
			navigation.cancel();
			if (confirm('Discard your unsaved changes?')) {
				allowNavigation = true;
				// Continue to the destination the user clicked, not always the detail page.
				const url = navigation.to?.url;
				void goto(url ? url.pathname + url.search + url.hash : `/doener/${data.restaurant.id}`);
			}
		}
	});

	function handleFileSelect(event: Event) {
		const target = event.target as HTMLInputElement;
		const file = target.files?.[0];
		if (file) {
			$form.doenerImage = file;
			updatePreview(file);
		}
	}

	function handleDrop(event: DragEvent) {
		event.preventDefault();
		dragActive = false;
		const file = event.dataTransfer?.files[0];
		if (file) {
			$form.doenerImage = file;
			updatePreview(file);
		}
	}

	function updatePreview(file: File) {
		if (previewUrl) URL.revokeObjectURL(previewUrl);
		previewUrl = URL.createObjectURL(file);
	}

	function clearImage() {
		if ($submitting) return;
		$form.doenerImage = undefined;
		if (previewUrl) {
			URL.revokeObjectURL(previewUrl);
			previewUrl = null;
		}
		if (fileInput) fileInput.value = '';
	}
</script>

<svelte:head>
	<title>Edit {data.restaurant.name} · Döner Rating</title>
</svelte:head>

<BackButton href="/doener/{data.restaurant.id}" label={data.restaurant.name} />

<header class="my-8 text-center">
	<div class="mb-4 flex justify-center">
		<div
			class="flex size-16 items-center justify-center rounded-2xl bg-gradient-to-br from-primary to-secondary"
		>
			<FluentEmojiStuffedFlatbread class="size-10" />
		</div>
	</div>
	<h1 class="text-3xl font-black text-base-content">Edit döner spot</h1>
	<p class="mt-2 text-base-content/60">
		{data.restaurant.city}, {data.restaurant.country}
	</p>
</header>

{#if $message}
	<div class="alert alert-error mb-4">
		<span>{$message}</span>
	</div>
{/if}

<!-- Client-side validation blocks the submit before any request is sent; list
     the errors so the click never looks like it did nothing. -->
{#if Object.values($errors).some(Boolean)}
	<div class="alert alert-error mb-4" role="alert">
		<ul class="list-inside list-disc text-sm">
			{#each Object.entries($errors) as [field, error] (field)}
				{#if error}<li>{error}</li>{/if}
			{/each}
		</ul>
	</div>
{/if}

<form method="POST" enctype="multipart/form-data" use:enhance class="mx-auto max-w-3xl space-y-5">
	<section class="card surface">
		<div class="card-body gap-4 p-4 md:p-6">
			<h2 class="flex items-center gap-2 text-lg font-semibold text-primary-content">
				<FluentLocation20Filled class="size-5" />
				Restaurant
			</h2>

			<label class="w-full">
				<span class="mb-1 font-medium">Restaurant name</span>
				<input
					type="text"
					name="restaurantName"
					bind:value={$form.restaurantName}
					maxlength="50"
					class="input w-full"
					class:input-error={$errors.restaurantName}
					disabled={$submitting}
				/>
				{#if $errors.restaurantName}
					<span class="mt-1 text-xs text-error">{$errors.restaurantName}</span>
				{/if}
			</label>

			<div>
				<span class="mb-1 block font-medium">Location</span>
				<LocationPicker bind:latitude={$form.latitude} bind:longitude={$form.longitude} />
				<!-- The picker renders no native fields; post the pin through hidden inputs. -->
				<input type="hidden" name="latitude" value={$form.latitude ?? ''} />
				<input type="hidden" name="longitude" value={$form.longitude ?? ''} />
				{#if $errors.latitude || $errors.longitude}
					<span class="mt-1 block text-xs text-error">{$errors.latitude || $errors.longitude}</span>
				{/if}
			</div>
		</div>
	</section>

	<section class="card surface">
		<div class="card-body gap-4 p-4 md:p-6">
			<h2 class="flex items-center gap-2 text-lg font-semibold text-primary-content">
				<FluentImage20Filled class="size-5" />
				Photo
			</h2>

			<div class="flex flex-col gap-4 sm:flex-row sm:items-center">
				<div class="h-28 w-28 shrink-0 overflow-hidden rounded-xl bg-base-300">
					{#if previewUrl}
						<img src={previewUrl} alt="New döner preview" class="size-full object-cover" />
					{:else if data.restaurant.currentImageUrl}
						<img
							src={data.restaurant.currentImageUrl}
							alt={data.restaurant.name}
							class="size-full object-cover"
						/>
					{:else}
						<div class="flex size-full items-center justify-center text-base-content/40">
							<FluentEmojiStuffedFlatbread class="size-10" />
						</div>
					{/if}
				</div>

				<div class="flex-1">
					<input
						bind:this={fileInput}
						type="file"
						name="doenerImage"
						accept="image/*"
						class="hidden"
						onchange={handleFileSelect}
						disabled={$submitting}
					/>
					<div
						role="button"
						tabindex="0"
						ondrop={handleDrop}
						ondragover={(event) => {
							event.preventDefault();
							dragActive = true;
						}}
						ondragleave={() => (dragActive = false)}
						onclick={() => fileInput?.click()}
						onkeydown={(event) => {
							if (event.key === 'Enter' || event.key === ' ') fileInput?.click();
						}}
						class="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed p-4 text-center transition-colors {dragActive
							? 'border-primary bg-primary/10'
							: 'border-base-300 hover:border-primary/60 hover:bg-base-300/40'}"
					>
						<p class="text-sm font-semibold">Drop a new photo or click to browse</p>
						<p class="mt-1 text-xs text-base-content/50">JPEG, PNG, WebP or HEIC · 10 MB max</p>
					</div>
					{#if previewUrl}
						<button type="button" class="btn btn-ghost btn-xs mt-2" onclick={clearImage}>
							Remove new photo
						</button>
					{/if}
				</div>
			</div>
		</div>
	</section>

	<section class="card surface">
		<div class="card-body gap-4 p-4 md:p-6">
			<h2 class="text-lg font-semibold text-primary-content">Bread</h2>
			<label>
				<span class="mb-1">Bread shape</span>
				<select
					name="breadShape"
					class="select w-full"
					value={$form.breadShape}
					onchange={(event) =>
						($form.breadShape = event.currentTarget.value as 'triangular' | 'circular' | 'long')}
					disabled={$submitting}
				>
					<option value="" disabled>Choose…</option>
					<option value="triangular">Triangular</option>
					<option value="circular">Circular</option>
					<option value="long">Long</option>
				</select>
			</label>
			<div class="flex flex-wrap gap-2">
				<label class="label cursor-pointer gap-2 rounded-lg bg-base-200 px-3 py-2">
					<input
						type="checkbox"
						name="breadHasSesame"
						class="checkbox checkbox-sm"
						bind:checked={$form.breadHasSesame}
					/>
					Sesame
				</label>
				<label class="label cursor-pointer gap-2 rounded-lg bg-base-200 px-3 py-2">
					<input
						type="checkbox"
						name="breadFluffyInside"
						class="checkbox checkbox-sm"
						bind:checked={$form.breadFluffyInside}
					/>
					Fluffy inside
				</label>
				<label class="label cursor-pointer gap-2 rounded-lg bg-base-200 px-3 py-2">
					<input
						type="checkbox"
						name="breadCrispyOutside"
						class="checkbox checkbox-sm"
						bind:checked={$form.breadCrispyOutside}
					/>
					Crispy outside
				</label>
			</div>
		</div>
	</section>

	<section class="card surface">
		<div class="card-body gap-4 p-4 md:p-6">
			<h2 class="text-lg font-semibold text-primary-content">Meat</h2>
			<div class="grid gap-3 sm:grid-cols-3">
				<label>
					<span class="mb-1">Style</span>
					<select
						name="meatType"
						class="select"
						value={$form.meatType}
						onchange={(event) =>
							($form.meatType = event.currentTarget.value as 'minced' | 'layered')}
						disabled={$submitting}
					>
						<option value="" disabled>Choose…</option>
						<option value="layered">Layered</option>
						<option value="minced">Minced</option>
					</select>
				</label>
				<label>
					<span class="mb-1">Protein</span>
					<select
						name="meatProtein"
						class="select"
						value={$form.meatProtein}
						onchange={(event) =>
							($form.meatProtein = event.currentTarget.value as
								'chicken' | 'beef' | 'lamb' | 'mixed')}
						disabled={$submitting}
					>
						<option value="" disabled>Choose…</option>
						<option value="chicken">Chicken</option>
						<option value="beef">Beef</option>
						<option value="lamb">Lamb</option>
						<option value="mixed">Mixed</option>
					</select>
				</label>
				<label>
					<span class="mb-1">Seasoning</span>
					<select
						name="meatSeasoning"
						class="select"
						value={$form.meatSeasoning}
						onchange={(event) =>
							($form.meatSeasoning = event.currentTarget.value as
								'pure' | 'seasoned' | 'phosphate')}
						disabled={$submitting}
					>
						<option value="" disabled>Choose…</option>
						<option value="pure">Pure</option>
						<option value="seasoned">Seasoned</option>
						<option value="phosphate">Phosphate</option>
					</select>
				</label>
			</div>
		</div>
	</section>

	<section class="card surface">
		<div class="card-body gap-4 p-4 md:p-6">
			<h2 class="text-lg font-semibold text-primary-content">Toppings & sauces</h2>
			<div class="grid gap-3 sm:grid-cols-2">
				<label>
					<span class="mb-1">Onions</span>
					<select
						name="onionLevel"
						class="select"
						value={$form.onionLevel ?? ''}
						onchange={(event) =>
							($form.onionLevel = (event.currentTarget.value || null) as 'mild' | 'spicy' | null)}
						disabled={$submitting}
					>
						<option value="">None</option>
						<option value="mild">Mild</option>
						<option value="spicy">Spicy</option>
					</select>
				</label>
				<label>
					<span class="mb-1">Red cabbage</span>
					<select
						name="krautLevel"
						class="select"
						value={$form.krautLevel ?? ''}
						onchange={(event) =>
							($form.krautLevel = (event.currentTarget.value || null) as 'mild' | 'sour' | null)}
						disabled={$submitting}
					>
						<option value="">None</option>
						<option value="mild">Mild</option>
						<option value="sour">Sour</option>
					</select>
				</label>
			</div>
			<div class="flex flex-wrap gap-2">
				<label class="label cursor-pointer gap-2 rounded-lg bg-base-200 px-3 py-2">
					<input
						type="checkbox"
						name="hasYoghurtSauce"
						class="checkbox checkbox-sm"
						bind:checked={$form.hasYoghurtSauce}
					/>
					Yoghurt sauce
				</label>
				<label class="label cursor-pointer gap-2 rounded-lg bg-base-200 px-3 py-2">
					<input
						type="checkbox"
						name="hasGarlicSauce"
						class="checkbox checkbox-sm"
						bind:checked={$form.hasGarlicSauce}
					/>
					Garlic sauce
				</label>
			</div>
		</div>
	</section>

	<div class="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
		<a href="/doener/{data.restaurant.id}" class="btn btn-ghost">Cancel</a>
		<button type="submit" class="btn btn-primary gap-2" disabled={$submitting}>
			{#if $submitting}
				<span class="loading loading-spinner loading-sm"></span>
				Saving…
			{:else}
				<FluentCheckmark20Filled class="size-5" />
				Save changes
			{/if}
		</button>
	</div>
</form>
