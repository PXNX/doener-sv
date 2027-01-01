import adapterVercel from '@sveltejs/adapter-vercel';
import adapterBun from '@sveltejs/adapter-bun';
import { sveltekit } from '@sveltejs/kit/vite';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vite';
import Icons from 'unplugin-icons/vite';

export default defineConfig({
	plugins: [
		tailwindcss(),
		sveltekit({
			adapter: process.env.VERCEL
				? adapterVercel({ runtime: 'bun1.x' })
				: adapterBun({ buildOptions: { compile: { aot: true } } }),
		}),
		Icons({
			compiler: 'svelte',
			// All icon sets are devDependencies; never write into node_modules.
			autoInstall: false,
			iconCustomizer(collection, icon, props) {
				props.mode = 'url';
			},
		}),
	],
	server: {
		allowedHosts: true,
		port: 5188,
		watch: {
			ignored: (path) =>
				/[\\/](node_modules|\.git|build|dist|\.vercel)[\\/]/.test(path) ||
				(path.includes('.svelte-kit') && !path.includes('paraglide')),
		},
	},
	ssr: {
		external: ['drizzle-orm', 'drizzle-kit'],
	},
	build: {
		// Ship the latest ES to every browser: Oxc performs minimal transpiling
		// instead of lowering to the Baseline Widely Available set
		// (Chrome 111+, Safari 16.4+, ...). No browser-support policy is pinned
		// in this repo, so the modern default is explicit here.
		target: 'esnext',
		// Keep the CSS payload small: lightningcss minifies and drops unused layers.
		cssMinify: 'lightningcss',
		reportCompressedSize: true,
	},
});
