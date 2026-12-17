import { defineConfig } from 'astro/config';
import checker from 'vite-plugin-checker';

export default defineConfig({
	site: 'https://amod.io',
	base: '/',
	output: 'static',
	build: {
		assets: 'assets',
		inlineStylesheets: 'auto',
	},
	vite: {
		plugins: process.argv.includes('dev')
			? [
					checker({
						enableBuild: false,
						typescript: true,
						oxlint: {
							lintCommand: 'oxlint src tests playwright.config.ts --type-aware --type-check',
							watchPath: 'src',
						},
						overlay: {
							initialIsOpen: false,
						},
					}),
				]
			: [],
		build: {
			rollupOptions: {
				output: {
					assetFileNames: 'assets/[name].[hash][extname]',
					chunkFileNames: 'assets/[name].[hash].js',
					entryFileNames: 'assets/[name].[hash].js',
				},
			},
		},
		dev: {
			sourcemap: {
				css: true,
			},
		},
	},
	markdown: {
		shikiConfig: {
			theme: 'github-dark',
			wrap: true,
		},
	},
});
