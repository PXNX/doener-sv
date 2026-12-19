<script lang="ts">
	import { releases, type Change, type ChangeKind } from '#lib/changelog';
	import FluentHistory24Regular from '~icons/fluent/history-24-regular';
	import FluentChevronDown20Regular from '~icons/fluent/chevron-down-20-regular';
	import FluentTag24Regular from '~icons/fluent/tag-24-regular';

	const kindMeta: Record<ChangeKind, { label: string; badge: string; icon: string }> = {
		added: { label: 'Added', badge: 'badge-success', icon: '✨' },
		changed: { label: 'Changed', badge: 'badge-info', icon: '🔧' },
		fixed: { label: 'Fixed', badge: 'badge-warning', icon: '🐛' },
		removed: { label: 'Removed', badge: 'badge-error', icon: '🗑️' },
		performance: { label: 'Faster', badge: 'badge-secondary', icon: '⚡' },
		security: { label: 'Security', badge: 'badge-error', icon: '🛡️' },
	};

	const allKinds = Object.keys(kindMeta) as ChangeKind[];

	let selectedKind = $state<ChangeKind | 'all'>('all');

	const visibleReleases = $derived(
		selectedKind === 'all'
			? releases
			: releases
					.map((release) => ({
						...release,
						changes: release.changes.filter((change) => change.kind === selectedKind),
					}))
					.filter((release) => release.changes.length > 0),
	);

	const totalChanges = releases.reduce((sum, release) => sum + release.changes.length, 0);

	function formatDay(date: string): string {
		return new Date(`${date}T00:00:00Z`).toLocaleDateString('en-US', {
			year: 'numeric',
			month: 'short',
			day: 'numeric',
			timeZone: 'UTC',
		});
	}

	// Group a release's entries under one heading per kind, in a stable order.
	function groupByKind(changes: Change[]): { kind: ChangeKind; changes: Change[] }[] {
		return allKinds
			.map((kind) => ({ kind, changes: changes.filter((change) => change.kind === kind) }))
			.filter((group) => group.changes.length > 0);
	}
</script>

<svelte:head>
	<title>Changelog · Döner Rating</title>
	<meta name="description" content="What changed on Döner Rating, newest first." />
</svelte:head>

<header class="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
	<div class="flex min-w-0 items-center gap-4">
		<div
			class="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary/15 text-primary"
		>
			<FluentHistory24Regular class="size-6" />
		</div>
		<div class="min-w-0">
			<h1 class="text-2xl font-black text-base-content">Changelog</h1>
			<p class="text-sm text-base-content/60">
				{releases.length} updates · {totalChanges} changes, newest first
			</p>
		</div>
	</div>

	<details class="dropdown dropdown-end">
		<summary class="btn btn-outline btn-sm gap-2">
			<FluentTag24Regular class="size-4" />
			{selectedKind === 'all' ? 'All changes' : kindMeta[selectedKind].label}
			<FluentChevronDown20Regular class="size-4" />
		</summary>
		<ul
			class="menu dropdown-content z-30 mt-2 w-52 rounded-box bg-base-100 p-2 shadow-xl ring-1 ring-base-300"
		>
			<li>
				<button class:active={selectedKind === 'all'} onclick={() => (selectedKind = 'all')}>
					All changes
				</button>
			</li>
			{#each allKinds as kind (kind)}
				<li>
					<button class:active={selectedKind === kind} onclick={() => (selectedKind = kind)}>
						<span aria-hidden="true">{kindMeta[kind].icon}</span>
						{kindMeta[kind].label}
					</button>
				</li>
			{/each}
		</ul>
	</details>
</header>

{#if visibleReleases.length === 0}
	<div class="card surface">
		<div class="card-body items-center py-12 text-center">
			<p class="text-base-content/60">No changes of that kind yet.</p>
		</div>
	</div>
{:else}
	<ul class="timeline timeline-vertical timeline-snap-icon max-md:timeline-compact">
		{#each visibleReleases as release, index (release.date)}
			<li class="defer-render [--defer-size:16rem]">
				{#if index > 0}<hr class="bg-base-300" />{/if}
				<div class="timeline-middle">
					<span
						class="flex size-9 items-center justify-center rounded-full {index === 0
							? 'bg-primary text-primary-content'
							: 'bg-base-300 text-base-content/70'}"
					>
						<span class="text-xs font-black">{release.date.slice(8)}</span>
					</span>
				</div>
				<div class="timeline-end mb-10 w-full md:min-w-0" id={release.date}>
					<div class="collapse collapse-arrow surface border">
						<input type="checkbox" checked={index === 0} aria-label="Toggle {release.title}" />
						<div class="collapse-title pr-10">
							<div class="flex flex-wrap items-center gap-2">
								<time class="font-mono text-xs text-base-content/50" datetime={release.date}>
									{formatDay(release.date)}
								</time>
								{#if index === 0}
									<span class="badge badge-success badge-outline badge-sm">Latest</span>
								{/if}
							</div>
							<h2 class="mt-2 text-lg font-bold text-base-content">{release.title}</h2>
							{#if release.summary}
								<p class="mt-1 text-sm text-base-content/60">{release.summary}</p>
							{/if}
						</div>
						<div class="collapse-content">
							<div class="space-y-4 border-t border-base-300 pt-3">
								{#each groupByKind(release.changes) as group (group.kind)}
									<section aria-label={kindMeta[group.kind].label}>
										<h3 class="mb-2 flex items-center gap-2">
											<span class="badge {kindMeta[group.kind].badge} badge-sm gap-1">
												<span aria-hidden="true">{kindMeta[group.kind].icon}</span>
												{kindMeta[group.kind].label}
											</span>
											<span class="text-xs text-base-content/40">{group.changes.length}</span>
										</h3>
										<ul class="space-y-1.5 pl-1">
											{#each group.changes as change, changeIndex (changeIndex)}
												<li class="flex items-start gap-2 text-sm text-base-content/80">
													<span class="mt-1.5 size-1.5 shrink-0 rounded-full bg-base-content/25"
													></span>
													<span>{change.text}</span>
												</li>
											{/each}
										</ul>
									</section>
								{/each}
							</div>
						</div>
					</div>
				</div>
				{#if index < visibleReleases.length - 1}<hr class="bg-base-300" />{/if}
			</li>
		{/each}
	</ul>
{/if}
