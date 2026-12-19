import { defineConfig, devices } from '@playwright/test';

const PORT = 5188;

export default defineConfig({
	testDir: 'tests/e2e',
	forbidOnly: !!process.env.CI,
	retries: process.env.CI ? 2 : 0,
	// The e2e server runs one in-memory database, so tests share its state and
	// run one at a time instead of racing each other.
	workers: 1,
	reporter: process.env.CI ? 'github' : 'html',
	use: {
		baseURL: `http://localhost:${PORT}`,
		trace: 'on-first-retry',
	},
	projects: [
		{
			name: 'chromium',
			use: { ...devices['Desktop Chrome'] },
		},
		{
			name: 'Mobile Chrome',
			use: { ...devices['Pixel 5'] },
		},
	],
	webServer: {
		// Mock database and a signed-in viewer, so the suite needs no secrets.
		// Admin is a superset of the normal role, so admin pages are covered too.
		command: 'MOCK_DB=1 MN_DEV_AUTH=admin bun run dev',
		url: `http://localhost:${PORT}`,
		reuseExistingServer: !process.env.CI,
		timeout: 120_000,
	},
});
