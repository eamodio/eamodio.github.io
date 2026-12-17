import { defineConfig } from '@playwright/test';

export default defineConfig({
	testDir: './tests',
	fullyParallel: true,
	workers: 2,
	timeout: 30_000,
	use: {
		baseURL: 'http://127.0.0.1:4332',
		headless: true,
		trace: 'retain-on-failure',
		launchOptions: {
			...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH
				? { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH }
				: {}),
		},
	},
	webServer: {
		command: 'node scripts/test-server.mjs',
		url: 'http://127.0.0.1:4332',
		reuseExistingServer: !process.env.CI,
	},
});
