<script lang="ts">
	import { releases, type ChangeKind } from '$lib/changelog';
	import FluentHistory24Regular from '~icons/fluent/history-24-regular';
	import FluentChevronDown20Regular from '~icons/fluent/chevron-down-20-regular';
	import FluentTag24Regular from '~icons/fluent/tag-24-regular';
	import FluentCalendar24Regular from '~icons/fluent/calendar-24-regular';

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

	// --- Release calendar -------------------------------------------------
	const releaseDates = new Set(releases.map((release) => release.date));
	const months = [...new Set(releases.map((release) => release.date.slice(0, 7)))];
	let selectedMonth = $state(months[0] ?? new Date().toISOString().slice(0, 7));

	const weekdays = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'];

	function monthLabel(month: string): string {
		return new Date(`${month}-01T00:00:00Z`).toLocaleDateString('en-US', {
			month: 'long',
			year: 'numeric',
			timeZone: 'UTC',
		});
	}

	const calendarWeeks = $derived.by(() => {
		const [year, month] = selectedMonth.split('-').map(Number);
		const first = new Date(Date.UTC(year, month - 1, 1));
		const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
		const leading = (first.getUTCDay() + 6) % 7; // Monday-first
		const cells: { day: number; date: string; inMonth: boolean; hasRelease: boolean }[] = [];

		for (let i = 0; i < leading; i++) {
			const date = new Date(Date.UTC(year, month - 1, i - leading + 1));
			cells.push({
				day: date.getUTCDate(),
				date: date.toISOString().slice(0, 10),
				inMonth: false,
				hasRelease: false,
			});
		}
		for (let day = 1; day <= daysInMonth; day++) {
			const date = `${selectedMonth}-${String(day).padStart(2, '0')}`;
			cells.push({ day, date, inMonth: true, hasRelease: releaseDates.has(date) });
		}
		while (cells.length % 7 !== 0) {
			const day = cells.length - leading - daysInMonth + 1;
			const date = new Date(Date.UTC(year, month, day));
			cells.push({
				day: date.getUTCDate(),
				date: date.toISOString().slice(0, 10),
				inMonth: false,
				hasRelease: false,
			});
		}

		const weeks: (typeof cells)[] = [];
		for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7));
		return weeks;
	});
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

<section class="card surface mb-8" aria-labelledby="release-calendar-title">
	<div class="card-body gap-3 p-4 sm:p-5">
		<div class="flex flex-wrap items-center justify-between gap-3">
			<h2
				id="release-calendar-title"
				class="flex items-center gap-2 text-sm font-bold tracking-wide text-base-content/80 uppercase"
			>
				<FluentCalendar24Regular class="size-4 text-primary" />
				Release calendar
			</h2>
			<details class="dropdown sm:dropdown-end">
				<summary class="btn btn-ghost btn-xs gap-1">
					{monthLabel(selectedMonth)}
					<FluentChevronDown20Regular class="size-3" />
				</summary>
				<ul
					class="menu dropdown-content z-30 mt-1 w-44 rounded-box bg-base-100 p-2 shadow-xl ring-1 ring-base-300"
				>
					{#each months as month (month)}
						<li>
							<button
								class:active={selectedMonth === month}
								onclick={() => (selectedMonth = month)}
							>
								{monthLabel(month)}
							</button>
						</li>
					{/each}
				</ul>
			</details>
		</div>

		<table class="table table-fixed text-center">
			<thead>
				<tr>
					{#each weekdays as weekday (weekday)}
						<th class="text-[11px] font-semibold text-base-content/40">{weekday}</th>
					{/each}
				</tr>
			</thead>
			<tbody>
				{#each calendarWeeks as week, weekIndex (weekIndex)}
					<tr>
						{#each week as cell (cell.date)}
							<td class="p-0.5">
								{#if cell.hasRelease}
									<a
										href="#{cell.date}"
										class="btn btn-primary btn-xs btn-circle"
										aria-label="Release on {formatDay(cell.date)}"
									>
										{cell.day}
									</a>
								{:else}
									<span
										class="inline-flex size-6 items-center justify-center text-xs {cell.inMonth
											? 'text-base-content/70'
											: 'text-base-content/20'}"
									>
										{cell.day}
									</span>
								{/if}
							</td>
						{/each}
					</tr>
				{/each}
			</tbody>
		</table>
	</div>
</section>

{#if visibleReleases.length === 0}
	<div class="card surface">
		<div class="card-body items-center py-12 text-center">
			<p class="text-base-content/60">No changes of that kind yet.</p>
		</div>
	</div>
{:else}
	<ul class="timeline timeline-vertical timeline-snap-icon max-md:timeline-compact">
		{#each visibleReleases as release, index (release.date)}
			<li>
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
							<ul class="space-y-2 border-t border-base-300 pt-3">
								{#each release.changes as change, changeIndex (changeIndex)}
									<li class="flex items-start gap-3 text-sm">
										<span class="badge {kindMeta[change.kind].badge} badge-sm mt-0.5 shrink-0">
											{kindMeta[change.kind].label}
										</span>
										<span class="text-base-content/80">{change.text}</span>
									</li>
								{/each}
							</ul>
						</div>
					</div>
				</div>
				{#if index < visibleReleases.length - 1}<hr class="bg-base-300" />{/if}
			</li>
		{/each}
	</ul>
{/if}
