import { defineConfig, devices } from '@playwright/test'

const PORT = 3210
const LOCAL_API = 'http://localhost:54399'

/** Tests the built site: the demo in the browser, and the signed-in pages on a local database. */
export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  reporter: 'list',
  use: { ...devices['Desktop Chrome'], baseURL: `http://localhost:${PORT}`, viewport: { width: 1440, height: 900 }, timezoneId: 'Asia/Bangkok' },
  webServer: [
    { command: 'node tests/db/start-api.ts', port: 54399, reuseExistingServer: false },
    {
      command: `npx next build && npx next start -p ${PORT}`,
      port: PORT,
      reuseExistingServer: false,
      timeout: 180_000,
      env: {
        BUILD_DIR: '.next-test',
        TEST_NOW: '2026-11-22T12:00:00+07:00',
        NEXT_PUBLIC_SUPABASE_URL: LOCAL_API,
        NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: 'local-test-key',
        SUPABASE_SECRET_KEY: 'local-test-secret',
        GMAIL_USER: 'nobody@example.com',
        GMAIL_APP_PASSWORD: 'none',
        GOOGLE_SIGN_IN_URL: `${LOCAL_API}/google`,
      },
    },
  ],
})
