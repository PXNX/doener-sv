#!/usr/bin/env bun
/**
 * A/B performance harness.
 *
 * Runs the production build against the in-memory mock database and records,
 * for a fixed set of routes:
 *  - latency (time to headers = SSR cost, and total body time), p50/p95
 *  - SQL query count per request (server stderr, MOCK_DB_LOG=1)
 *  - client bundle sizes (raw + gzip) of the build output
 *
 * Usage:
 *   bun scripts/bench.ts --label baseline --out /tmp/opencode/bench-baseline.json
 *   bun scripts/bench.ts --label after    --out /tmp/opencode/bench-after.json
 *   bun scripts/bench.ts --compare /tmp/opencode/bench-baseline.json /tmp/opencode/bench-after.json
 *
 * The build is only run with --build (it is the slowest step); otherwise the
 * existing `.svelte-kit/output` is reused.
 */
import { spawn } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, extname } from 'node:path';
import { gzipSync } from 'node:zlib';

const PORT = 5199;
// vite preview binds "localhost", which is IPv6-only on some hosts.
let BASE = `http://127.0.0.1:${PORT}`;
const WARMUP = 3;
const ITERATIONS = 20;

interface RouteSpec {
	name: string;
	path: string;
}

// Routes that exercise the heavy server loads: search (text + distance),
// detail page, reviews API, plus cheap pages as a reference.
const ROUTES: RouteSpec[] = [
	{ name: 'home', path: '/' },
	{ name: 'search-text', path: '/?location=Berlin' },
	{
		name: 'search-distance',
		path: '/?latitude=52.52&longitude=13.405&sortBy=distance',
	},
	{ name: 'search-filters', path: '/?location=Berlin&minRating=4&meatChicken=true' },
	{ name: 'detail', path: '/doener/1' },
	{ name: 'reviews-api', path: '/doener/1/reviews' },
	{ name: 'about', path: '/about' },
	{ name: 'changelog', path: '/changelog' },
];

interface RouteResult {
	name: string;
	path: string;
	ttfb: MetricSummary;
	total: MetricSummary;
	queries: number[];
	status: number;
	bodyBytes: number;
	/** Bytes the browser must download before the page can hydrate (modulepreload + stylesheets). */
	assetsRaw: number;
	assetsGzip: number;
	htmlGzip: number;
}

interface MetricSummary {
	min: number;
	p50: number;
	p95: number;
	mean: number;
}

interface BenchResult {
	label: string;
	timestamp: string;
	routes: RouteResult[];
	bundle: BundleSummary;
}

interface BundleSummary {
	jsBytes: number;
	jsGzipBytes: number;
	cssBytes: number;
	cssGzipBytes: number;
	totalBytes: number;
	totalGzipBytes: number;
	largest: { file: string; raw: number; gzip: number }[];
}

function summarize(values: number[]): MetricSummary {
	const sorted = [...values].sort((a, b) => a - b);
	const pick = (q: number) => sorted[Math.min(sorted.length - 1, Math.floor(q * sorted.length))];
	return {
		min: round(sorted[0]),
		p50: round(pick(0.5)),
		p95: round(pick(0.95)),
		mean: round(values.reduce((a, b) => a + b, 0) / values.length),
	};
}

const round = (n: number) => Math.round(n * 100) / 100;

/** Robust central value for per-request counts: one misattributed log line can't skew it. */
const median = (values: number[]) =>
	values.length === 0 ? 0 : [...values].sort((a, b) => a - b)[Math.floor(values.length / 2)];

function walk(dir: string, out: string[] = []): string[] {
	for (const entry of readdirSync(dir)) {
		const full = join(dir, entry);
		if (statSync(full).isDirectory()) walk(full, out);
		else out.push(full);
	}
	return out;
}

/**
 * Bytes the browser downloads for a page before hydration: every
 * `_app/immutable` file referenced by the HTML (modulepreload + stylesheets),
 * deduplicated and gzipped per file like the transfer would be.
 */
function pageAssets(html: string): { raw: number; gzip: number } {
	const root = '.svelte-kit/output/client';
	const seen = new Set<string>();
	let raw = 0;
	let gzip = 0;
	for (const match of html.matchAll(/(?:href|src)="[^"]*?(_app\/immutable\/[^"]+)"/g)) {
		const path = match[1];
		if (seen.has(path)) continue;
		seen.add(path);
		const file = join(root, path);
		if (!existsSync(file)) continue;
		const bytes = readFileSync(file);
		raw += bytes.length;
		gzip += gzipSync(bytes, { level: 6 }).length;
	}
	return { raw, gzip };
}

function bundleSummary(): BundleSummary {
	const root = '.svelte-kit/output/client';
	const files = existsSync(root) ? walk(root) : [];
	const entries = files.map((file) => {
		const raw = readFileSync(file);
		return {
			file: file.replace(`${root}/`, ''),
			ext: extname(file),
			raw: raw.length,
			gzip: gzipSync(raw, { level: 6 }).length,
		};
	});
	const sum = (pred: (e: (typeof entries)[number]) => boolean, key: 'raw' | 'gzip') =>
		entries.filter(pred).reduce((total, e) => total + e[key], 0);
	const isJs = (e: (typeof entries)[number]) => e.ext === '.js';
	const isCss = (e: (typeof entries)[number]) => e.ext === '.css';

	return {
		jsBytes: sum(isJs, 'raw'),
		jsGzipBytes: sum(isJs, 'gzip'),
		cssBytes: sum(isCss, 'raw'),
		cssGzipBytes: sum(isCss, 'gzip'),
		totalBytes: sum(() => true, 'raw'),
		totalGzipBytes: sum(() => true, 'gzip'),
		largest: entries
			.sort((a, b) => b.raw - a.raw)
			.slice(0, 15)
			.map(({ file, raw, gzip }) => ({ file, raw, gzip })),
	};
}

async function waitForServer(timeoutMs = 120_000) {
	const candidates = [`http://127.0.0.1:${PORT}`, `http://[::1]:${PORT}`];
	const start = Date.now();
	while (Date.now() - start < timeoutMs) {
		for (const origin of candidates) {
			try {
				const res = await fetch(`${origin}/about`);
				if (res.ok) {
					BASE = origin;
					return;
				}
			} catch {
				// not up yet
			}
		}
		await Bun.sleep(250);
	}
	throw new Error('preview server did not come up');
}

function run(cmd: string[], env: Record<string, string>) {
	return spawn(cmd[0], cmd.slice(1), {
		env: { ...process.env, ...env },
		stdio: ['ignore', 'pipe', 'pipe'],
	});
}

async function bench(label: string, build: boolean): Promise<BenchResult> {
	if (build) {
		console.error('building...');
		const buildStart = performance.now();
		const buildProc = run(['bun', 'run', 'build'], {});
		const buildExit = await new Promise<number>((resolve) =>
			buildProc.on('exit', (c) => resolve(c ?? 1)),
		);
		if (buildExit !== 0) throw new Error('build failed');
		console.error(`build took ${round(performance.now() - buildStart)}ms`);
	}

	const server = run(['bun', 'run', 'preview', '--', '--port', String(PORT), '--strictPort'], {
		MOCK_DB: '1',
		MOCK_STORAGE: '1',
		MOCK_DB_LOG: '1',
	});

	// SQL count per request: the server logs one line per query when
	// MOCK_DB_LOG=1. Reset the counter between requests.
	let sqlCount = 0;
	let pending = '';
	const consume = (chunk: Buffer) => {
		// Log lines can be split across pipe chunks: carry a short tail over so
		// a token like "[SQ" + "L]" is still counted exactly once.
		const text = pending + chunk.toString();
		sqlCount += (text.match(/\[SQL\]/g) ?? []).length;
		pending = text.slice(-4);
	};
	server.stderr?.on('data', consume);
	server.stdout?.on('data', consume);

	try {
		await waitForServer();

		const routes: RouteResult[] = [];
		for (const route of ROUTES) {
			const ttfb: number[] = [];
			const total: number[] = [];
			const queries: number[] = [];
			let status = 0;
			let bodyBytes = 0;
			let assetsRaw = 0;
			let assetsGzip = 0;
			let htmlGzip = 0;

			for (let i = 0; i < WARMUP + ITERATIONS; i++) {
				sqlCount = 0;
				const start = performance.now();
				const res = await fetch(`${BASE}${route.path}`);
				const headersAt = performance.now();
				const body = await res.text();
				const end = performance.now();
				status = res.status;
				bodyBytes = body.length;
				if (i >= WARMUP) {
					const assets = pageAssets(body);
					assetsRaw = assets.raw;
					assetsGzip = assets.gzip;
					htmlGzip = gzipSync(body, { level: 6 }).length;
				}
				// Give the server a tick to flush its SQL log lines.
				await Bun.sleep(5);

				if (i >= WARMUP) {
					ttfb.push(headersAt - start);
					total.push(end - start);
					queries.push(sqlCount);
				}
			}

			routes.push({
				name: route.name,
				path: route.path,
				ttfb: summarize(ttfb),
				total: summarize(total),
				queries,
				status,
				bodyBytes,
				assetsRaw,
				assetsGzip,
				htmlGzip,
			});
		}

		return { label, timestamp: new Date().toISOString(), routes, bundle: bundleSummary() };
	} finally {
		server.kill('SIGTERM');
		// Don't leave the preview server behind if it ignores SIGTERM.
		setTimeout(() => server.kill('SIGKILL'), 3000).unref();
	}
}

function printResult(result: BenchResult) {
	console.log(`\n== ${result.label} (${result.timestamp}) ==\n`);
	console.log(
		'route             status   TTFB p50   TTFB p95   total p50   total p95   SQL/req   assets gz   html gz',
	);
	for (const route of result.routes) {
		const sql = route.queries.length ? `${median(route.queries)}` : '-';
		console.log(
			`${route.name.padEnd(16)}  ${route.status}  ${String(route.ttfb.p50).padStart(9)}  ${String(route.ttfb.p95).padStart(9)}  ${String(route.total.p50).padStart(9)}  ${String(route.total.p95).padStart(9)}  ${sql.padStart(7)}  ${kb(route.assetsGzip).padStart(9)}  ${kb(route.htmlGzip).padStart(8)}`,
		);
	}
	const b = result.bundle;
	console.log(
		`\nbundle: js ${kb(b.jsBytes)} raw / ${kb(b.jsGzipBytes)} gzip, css ${kb(b.cssBytes)} raw / ${kb(b.cssGzipBytes)} gzip, total ${kb(b.totalBytes)} raw / ${kb(b.totalGzipBytes)} gzip`,
	);
	console.log('largest chunks:');
	for (const entry of b.largest.slice(0, 10)) {
		console.log(`  ${kb(entry.raw).padStart(9)}  ${kb(entry.gzip).padStart(8)} gz  ${entry.file}`);
	}
}

const kb = (n: number) => `${(n / 1024).toFixed(1)}K`;

function compare(before: BenchResult, after: BenchResult) {
	console.log(`\n== A/B: ${before.label} -> ${after.label} ==\n`);
	console.log('route             TTFB p50            total p50            SQL/req   assets gz');
	for (const a of after.routes) {
		const b = before.routes.find((r) => r.name === a.name);
		if (!b) continue;
		const delta = (beforeValue: number, afterValue: number) => {
			const diff = ((afterValue - beforeValue) / beforeValue) * 100;
			const sign = diff > 0 ? '+' : '';
			return `${beforeValue} -> ${afterValue} (${sign}${diff.toFixed(1)}%)`;
		};
		const sqlB = median(b.queries);
		const sqlA = median(a.queries);
		const assets =
			b.assetsGzip && a.assetsGzip
				? delta(b.assetsGzip, a.assetsGzip)
				: `${kb(a.assetsGzip)} (no baseline)`;
		console.log(
			`${a.name.padEnd(16)}  ${delta(b.ttfb.p50, a.ttfb.p50).padEnd(22)} ${delta(b.total.p50, a.total.p50).padEnd(22)} ${sqlB} -> ${sqlA}   ${assets}`,
		);
	}
	const bb = before.bundle;
	const ab = after.bundle;
	const bundleDelta = (beforeValue: number, afterValue: number) => {
		const diff = ((afterValue - beforeValue) / beforeValue) * 100;
		const sign = diff > 0 ? '+' : '';
		return `${kb(beforeValue)} -> ${kb(afterValue)} (${sign}${diff.toFixed(1)}%)`;
	};
	console.log(`\nbundle js gzip:  ${bundleDelta(bb.jsGzipBytes, ab.jsGzipBytes)}`);
	console.log(`bundle css gzip: ${bundleDelta(bb.cssGzipBytes, ab.cssGzipBytes)}`);
	console.log(`bundle total:    ${bundleDelta(bb.totalGzipBytes, ab.totalGzipBytes)}`);
}

// --- main ---
const args = process.argv.slice(2);
const flag = (name: string) => {
	const i = args.indexOf(name);
	return i >= 0 ? args[i + 1] : undefined;
};

if (args.includes('--compare')) {
	const [before, after] = args.slice(args.indexOf('--compare') + 1, args.indexOf('--compare') + 3);
	compare(JSON.parse(readFileSync(before, 'utf8')), JSON.parse(readFileSync(after, 'utf8')));
} else {
	const label = flag('--label') ?? 'bench';
	const out = flag('--out') ?? `/tmp/opencode/bench-${label}.json`;
	const result = await bench(label, args.includes('--build'));
	printResult(result);
	await Bun.write(out, JSON.stringify(result, null, '\t'));
	console.log(`\nwrote ${out}`);
}
