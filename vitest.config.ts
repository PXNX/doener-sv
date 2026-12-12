import { defineConfig } from 'vitest/config';
import { sveltekit } from '@sveltejs/kit/vite';
import { svelteTesting } from '@testing-library/svelte/vite';
import Icons from 'unplugin-icons/vite';

export default defineConfig({
	plugins: [
		sveltekit({ alias: { $lib: 'src/lib' } }),
		Icons({
			compiler: 'svelte',
			autoInstall: true,
			iconCustomizer(collection, icon, props) {
				props.mode = 'url';
			}
		}),
		svelteTesting()
	],
	test: {
		include: ['tests/**/*.test.ts', 'tests/**/*.spec.ts'],
		environment: 'node',
		// PGlite-based mock database tests need a few seconds to boot.
		testTimeout: 20000,
		setupFiles: ['./tests/setup.ts']
	}
});
