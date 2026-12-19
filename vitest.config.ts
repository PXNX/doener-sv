import { defineConfig } from 'vitest/config';
import { sveltekit } from '@sveltejs/kit/vite';
import { svelteTesting } from '@testing-library/svelte/vite';
import Icons from 'unplugin-icons/vite';

export default defineConfig({
	plugins: [
		sveltekit(),
		Icons({
			compiler: 'svelte',
			// All icon sets are devDependencies; never write into node_modules.
			autoInstall: false,
			iconCustomizer(collection, icon, props) {
				props.mode = 'url';
			},
		}),
		svelteTesting(),
	],
	test: {
		include: ['tests/**/*.test.ts', 'tests/**/*.spec.ts'],
		// Playwright specs live here and use their own runner.
		exclude: ['tests/e2e/**'],
		environment: 'node',
		// PGlite-based mock database tests need a few seconds to boot.
		testTimeout: 20000,
		// Keep the worker count low: this app is developed on memory-constrained hosts.
		maxWorkers: 2,
		setupFiles: ['./tests/setup.ts'],
	},
});
