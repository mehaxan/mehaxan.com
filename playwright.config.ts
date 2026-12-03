import { defineConfig, devices } from '@playwright/test';

const PORT = 4321;

export default defineConfig({
  testDir: './tests',
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? 'github' : 'list',
  use: { baseURL: `http://localhost:${PORT}` },
  projects: [
    {
      name: 'desktop',
      use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } },
    },
    { name: 'mobile', use: { ...devices['Pixel 7'], viewport: { width: 390, height: 844 } } },
  ],
  // Tests run against the production server, the same entry Railway runs.
  webServer: {
    command: 'node server/entry.mjs',
    url: `http://localhost:${PORT}`,
    env: { PORT: String(PORT), CONTACT_DRY_RUN: 'true' },
    reuseExistingServer: !process.env.CI,
  },
});
