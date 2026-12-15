<script lang="ts">
	import { superForm } from 'sveltekit-superforms';
	import { valibotClient } from 'sveltekit-superforms/adapters/valibot';
	import { createDoenerSchema } from './schema';
	import FluentEmojiStuffedFlatbread from '~icons/fluent-emoji/stuffed-flatbread';
	import FluentCheckmark20Filled from '~icons/fluent/checkmark-20-filled';
	import FluentImage20Filled from '~icons/fluent/image-20-filled';
	import FluentLocation20Filled from '~icons/fluent/location-20-filled';
	import BackButton from '$lib/components/BackButton.svelte';
	import LocationPicker from '$lib/components/maps/LocationPicker.svelte';
	import { t } from '$lib/i18n';
	import type { PageData, ActionData } from './$types';

	let { data, form: actionData }: { data: PageData; form: ActionData } = $props();

	interface DuplicateSpot {
		id: number;
		name: string;
		city: string;
		distanceM: number;
	}

	// The action returns these when the new spot looks like an existing one.
	const duplicates = $derived<DuplicateSpot[]>(
		actionData && typeof actionData === 'object' && 'duplicates' in actionData
			? (actionData.duplicates as DuplicateSpot[])
			: [],
	);

	// svelte-ignore state_referenced_locally
	const { form, errors, message, enhance, submitting, delayed } = superForm(data.form, {
		validators: valibotClient(createDoenerSchema),
		multipleSubmits: 'prevent',
		clearOnSubmit: 'none',
		taintedMessage: null,
	});

	let previewUrl = $state<string | null>(null);
	let dragActive = $state(false);
	let fileInput = $state<HTMLInputElement>();

	function handleLocationChange(lat: number, lon: number, _address?: string) {
		$form.latitude = lat;
		$form.longitude = lon;
	}

	// Cropper states
	let cropDialog = $state<HTMLDialogElement>();
	let cropperImage = $state<string | null>(null);
	let cropCanvas = $state<HTMLCanvasElement>();
	let cropContext: CanvasRenderingContext2D | null = null;
	let img: HTMLImageElement | null = null;
	let isDragging = $state(false);
	let dragStart = $state({ x: 0, y: 0 });
	let cropArea = $state({ x: 0, y: 0, size: 0 });
	let scale = $state(1);

	function openFilePicker() {
		if ($submitting) return;
		fileInput?.click();
	}

	function handleDropZoneKeydown(event: KeyboardEvent) {
		if (event.key === 'Enter' || event.key === ' ') {
			event.preventDefault();
			openFilePicker();
		}
	}

	function handleFileSelect(event: Event) {
		const target = event.target as HTMLInputElement;
		const file = target.files?.[0];
		if (file) openCropper(file);
	}

	function handleDrop(event: DragEvent) {
		event.preventDefault();
		dragActive = false;
		const file = event.dataTransfer?.files[0];
		if (file) openCropper(file);
	}

	function handleDragOver(event: DragEvent) {
		event.preventDefault();
		dragActive = true;
	}

	function handleDragLeave() {
		dragActive = false;
	}

	function openCropper(file: File) {
		const reader = new FileReader();
		reader.onload = (e) => {
			cropperImage = e.target?.result as string;
			if (cropDialog && !cropDialog.open) cropDialog.showModal();
			setTimeout(initializeCropper, 50);
		};
		reader.readAsDataURL(file);
	}

	function initializeCropper() {
		if (!cropCanvas || !cropperImage) return;
		cropContext = cropCanvas.getContext('2d');
		if (!cropContext) return;

		img = new Image();
		img.onload = () => {
			if (!img || !cropCanvas) return;
			const maxSize = 600;
			const aspectRatio = img.width / img.height;

			if (img.width > img.height) {
				cropCanvas.width = maxSize;
				cropCanvas.height = maxSize / aspectRatio;
			} else {
				cropCanvas.height = maxSize;
				cropCanvas.width = maxSize * aspectRatio;
			}

			const minDimension = Math.min(cropCanvas.width, cropCanvas.height);
			cropArea = {
				x: (cropCanvas.width - minDimension) / 2,
				y: (cropCanvas.height - minDimension) / 2,
				size: minDimension,
			};
			scale = cropCanvas.width / img.width;
			drawCropper();
		};
		img.src = cropperImage;
	}

	function drawCropper() {
		if (!cropContext || !img || !cropCanvas) return;
		cropContext.clearRect(0, 0, cropCanvas.width, cropCanvas.height);
		cropContext.drawImage(img, 0, 0, cropCanvas.width, cropCanvas.height);
		cropContext.fillStyle = 'rgba(0, 0, 0, 0.5)';
		cropContext.fillRect(0, 0, cropCanvas.width, cropCanvas.height);
		cropContext.clearRect(cropArea.x, cropArea.y, cropArea.size, cropArea.size);
		cropContext.drawImage(
			img,
			cropArea.x / scale,
			cropArea.y / scale,
			cropArea.size / scale,
			cropArea.size / scale,
			cropArea.x,
			cropArea.y,
			cropArea.size,
			cropArea.size,
		);
		cropContext.strokeStyle = '#fb923c';
		cropContext.lineWidth = 3;
		cropContext.strokeRect(cropArea.x, cropArea.y, cropArea.size, cropArea.size);

		const handleSize = 20;
		cropContext.fillStyle = '#fb923c';
		for (const corner of [
			{ x: cropArea.x, y: cropArea.y },
			{ x: cropArea.x + cropArea.size, y: cropArea.y },
			{ x: cropArea.x, y: cropArea.y + cropArea.size },
			{ x: cropArea.x + cropArea.size, y: cropArea.y + cropArea.size },
		]) {
			cropContext.fillRect(
				corner.x - handleSize / 2,
				corner.y - handleSize / 2,
				handleSize,
				handleSize,
			);
		}
	}

	function getCanvasPoint(event: PointerEvent) {
		if (!cropCanvas) return { x: 0, y: 0 };
		const rect = cropCanvas.getBoundingClientRect();
		const scaleX = rect.width ? cropCanvas.width / rect.width : 1;
		const scaleY = rect.height ? cropCanvas.height / rect.height : 1;
		return {
			x: (event.clientX - rect.left) * scaleX,
			y: (event.clientY - rect.top) * scaleY,
		};
	}

	function handlePointerDown(event: PointerEvent) {
		if (!cropCanvas) return;
		const { x, y } = getCanvasPoint(event);
		if (
			x >= cropArea.x &&
			x <= cropArea.x + cropArea.size &&
			y >= cropArea.y &&
			y <= cropArea.y + cropArea.size
		) {
			isDragging = true;
			dragStart = { x: x - cropArea.x, y: y - cropArea.y };
			cropCanvas.setPointerCapture(event.pointerId);
		}
	}

	function handlePointerMove(event: PointerEvent) {
		if (!isDragging || !cropCanvas) return;
		const { x, y } = getCanvasPoint(event);
		const newX = Math.max(0, Math.min(x - dragStart.x, cropCanvas.width - cropArea.size));
		const newY = Math.max(0, Math.min(y - dragStart.y, cropCanvas.height - cropArea.size));
		cropArea = { ...cropArea, x: newX, y: newY };
		drawCropper();
	}

	function handlePointerUp() {
		isDragging = false;
	}

	function handleWheel(event: WheelEvent) {
		event.preventDefault();
		if (!cropCanvas) return;
		const delta = event.deltaY > 0 ? -10 : 10;
		const newSize = Math.max(
			50,
			Math.min(cropArea.size + delta, Math.min(cropCanvas.width, cropCanvas.height)),
		);
		const centerX = cropArea.x + cropArea.size / 2;
		const centerY = cropArea.y + cropArea.size / 2;
		const newX = Math.max(0, Math.min(centerX - newSize / 2, cropCanvas.width - newSize));
		const newY = Math.max(0, Math.min(centerY - newSize / 2, cropCanvas.height - newSize));
		cropArea = { x: newX, y: newY, size: newSize };
		drawCropper();
	}

	async function applyCrop() {
		if (!img || !cropCanvas) return;
		const outputCanvas = document.createElement('canvas');
		const outputSize = 800;
		outputCanvas.width = outputSize;
		outputCanvas.height = outputSize;
		const outputContext = outputCanvas.getContext('2d');
		if (!outputContext) return;

		outputContext.drawImage(
			img,
			cropArea.x / scale,
			cropArea.y / scale,
			cropArea.size / scale,
			cropArea.size / scale,
			0,
			0,
			outputSize,
			outputSize,
		);

		outputCanvas.toBlob(
			(blob) => {
				if (!blob) return;
				const file = new File([blob], 'cropped-doener.jpg', { type: 'image/jpeg' });
				$form.doenerImage = file;
				// The form is posted as multipart FormData from the native input,
				// so the cropped file must replace whatever the input holds.
				if (fileInput) {
					const transfer = new DataTransfer();
					transfer.items.add(file);
					fileInput.files = transfer.files;
				}
				updatePreview(file);
				closeCropper();
			},
			'image/jpeg',
			0.9,
		);
	}

	function resetCropper() {
		cropperImage = null;
		img = null;
		isDragging = false;
		if (fileInput) fileInput.value = '';
	}

	function closeCropper() {
		if (cropDialog?.open) cropDialog.close();
		resetCropper();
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

	$effect(() => {
		return () => {
			if (previewUrl) URL.revokeObjectURL(previewUrl);
			if (cropperImage) cropperImage = null;
		};
	});
</script>

<svelte:head>
	<title>Add a Döner Spot - Döner Rating</title>
</svelte:head>

<!-- Image Cropper Modal -->
<dialog bind:this={cropDialog} class="modal" onclose={resetCropper} aria-labelledby="crop-title">
	<div class="modal-box max-w-2xl">
		<h3 id="crop-title" class="mb-2 text-xl font-bold text-primary">Crop Your Photo</h3>
		<div class="flex justify-center">
			<canvas
				bind:this={cropCanvas}
				onpointerdown={handlePointerDown}
				onpointermove={handlePointerMove}
				onpointerup={handlePointerUp}
				onpointercancel={handlePointerUp}
				onpointerleave={handlePointerUp}
				onwheel={handleWheel}
				class="cursor-move rounded-lg border-2 border-primary/40"
				style="max-width: 100%; height: auto; touch-action: none;"
			></canvas>
		</div>
		<div class="modal-action mt-2">
			<button type="button" onclick={closeCropper} class="btn">Cancel</button>
			<button type="button" onclick={applyCrop} class="btn btn-primary">
				<FluentCheckmark20Filled class="size-5" />
				Apply Crop
			</button>
		</div>
	</div>
	<form method="dialog" class="modal-backdrop">
		<button>close</button>
	</form>
</dialog>

<div class="mx-auto max-w-3xl space-y-5">
	<BackButton href="/" class="mb-4" />

	<!-- Header -->
	<header class="flex items-center gap-4">
		<div
			class="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary/15 text-primary"
		>
			<FluentEmojiStuffedFlatbread class="size-6" />
		</div>
		<div class="min-w-0">
			<h1 class="text-2xl font-black">Add a Döner Spot</h1>
			<p class="text-sm text-base-content/60">
				Pin a new restaurant — you'll review it in the next step
			</p>
		</div>
	</header>

	<!-- Error Message -->
	{#if $message}
		<div class="alert alert-error">
			<span>{$message}</span>
		</div>
	{/if}

	<!-- Possible duplicate -->
	{#if duplicates.length > 0}
		<div class="alert alert-warning" role="alert">
			<div>
				<p class="font-semibold">{$t('create.duplicateTitle')}</p>
				<p class="text-sm">{$t('create.duplicateBody')}</p>
				<ul class="mt-2 space-y-1">
					{#each duplicates as duplicate (duplicate.id)}
						<li>
							<a href="/doener/{duplicate.id}" class="link font-semibold" data-sveltekit-reload>
								{duplicate.name} · {duplicate.city}
								{#if duplicate.distanceM <= 1000}
									· {duplicate.distanceM} m
								{/if}
							</a>
						</li>
					{/each}
				</ul>
			</div>
		</div>
	{/if}

	<!-- Form -->
	<form method="POST" enctype="multipart/form-data" use:enhance class="space-y-5">
		<!-- Restaurant Name & Location -->
		<section class="card surface">
			<div class="card-body gap-4 p-4 md:p-6">
				<h2 class="flex items-center gap-2 text-lg font-semibold text-primary-content">
					<FluentLocation20Filled class="size-5" />
					Restaurant Location
				</h2>

				<label class="w-full">
					<span class="mb-1 font-medium">
						Restaurant Name <span class="text-error">*</span>
					</span>
					<input
						type="text"
						id="restaurantName"
						name="restaurantName"
						bind:value={$form.restaurantName}
						placeholder="e.g., Mustafa's Gemüse Döner"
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
					<span class="mb-1 block font-medium">
						Location <span class="text-error">*</span>
					</span>
					<LocationPicker
						bind:latitude={$form.latitude}
						bind:longitude={$form.longitude}
						onLocationChange={handleLocationChange}
					/>
					<!-- The picker renders no native fields; post the pin through hidden inputs. -->
					<input type="hidden" name="latitude" value={$form.latitude ?? ''} />
					<input type="hidden" name="longitude" value={$form.longitude ?? ''} />
					{#if $errors.latitude || $errors.longitude}
						<p class="mt-1 text-xs text-error">
							{$errors.latitude || $errors.longitude}
						</p>
					{/if}
				</div>
			</div>
		</section>

		<!-- Döner Image -->
		<section class="card surface">
			<div class="card-body gap-4 p-4 md:p-6">
				<h2 class="flex items-center gap-2 text-lg font-semibold text-primary-content">
					<FluentImage20Filled class="size-5" />
					Photo (Optional)
				</h2>

				<div class="relative">
					<label for="doenerImage" class="sr-only">Döner photo</label>
					<input
						bind:this={fileInput}
						type="file"
						id="doenerImage"
						name="doenerImage"
						accept="image/*"
						class="hidden"
						onchange={handleFileSelect}
						disabled={$submitting}
					/>

					<div
						role="button"
						tabindex="0"
						aria-label="Upload a photo"
						onclick={openFilePicker}
						onkeydown={handleDropZoneKeydown}
						ondrop={handleDrop}
						ondragover={handleDragOver}
						ondragleave={handleDragLeave}
						class="group w-full cursor-pointer overflow-hidden rounded-xl border-2 border-dashed transition-all duration-200 active:scale-[0.98] {dragActive
							? 'border-primary bg-primary/10'
							: $form.doenerImage
								? 'border-success bg-success/5'
								: 'border-primary/30'} {$submitting
							? 'pointer-events-none opacity-50'
							: ''} {!$submitting && !$form.doenerImage
							? 'hover:border-primary/50 hover:bg-primary/10'
							: ''} {$errors.doenerImage ? 'border-error' : ''}"
					>
						{#if !$form.doenerImage}
							<div class="flex min-h-[120px] flex-col items-center justify-center gap-3 p-6">
								<div
									class="rounded-full bg-primary/15 p-3 text-primary transition-transform group-hover:scale-110"
								>
									<FluentImage20Filled class="size-8" />
								</div>
								<div class="text-center">
									<p class="text-base font-semibold">
										{#if dragActive}
											Drop photo here
										{:else if $submitting}
											Uploading...
										{:else}
											Tap to upload a photo
										{/if}
									</p>
									{#if !$submitting}
										<p class="mt-1 text-sm text-base-content/60">
											Images only • 10MB max • Will be cropped to square
										</p>
									{/if}
								</div>
							</div>
						{:else}
							<div class="relative">
								<div class="flex items-center justify-center bg-base-300/50 p-6">
									<img
										src={previewUrl}
										alt="Döner preview"
										class="max-h-64 rounded-lg object-contain"
									/>
								</div>
								<div
									class="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/50 opacity-0 transition-opacity group-hover:opacity-100"
								>
									<p class="text-base font-semibold text-white">Tap to change</p>
								</div>
							</div>
						{/if}
					</div>

					{#if $form.doenerImage}
						<button
							type="button"
							onclick={clearImage}
							disabled={$submitting}
							aria-label="Remove photo"
							class="btn btn-circle btn-sm absolute top-2 right-2 border-0 bg-base-100/80 hover:bg-base-100"
						>
							✕
						</button>
					{/if}
				</div>

				{#if $errors.doenerImage}
					<p class="text-xs text-error">{$errors.doenerImage}</p>
				{/if}
			</div>
		</section>

		<!-- Submit -->
		<div class="flex gap-3">
			<a href="/" class="btn flex-1" class:btn-disabled={$submitting}>Cancel</a>
			<button type="submit" disabled={$submitting} class="btn btn-primary flex-1 gap-2">
				{#if $delayed}
					<span class="loading loading-spinner loading-sm"></span>
					Creating...
				{:else}
					<FluentCheckmark20Filled class="size-5" />
					Add & Review →
				{/if}
			</button>
		</div>
	</form>
</div>
