import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: './tests',
  testIgnore: ['**/unit/**', '**/component/**', '**/support/**'],
  workers: 1,
  timeout: 30_000,
  use: { browserName: 'chromium', trace: 'retain-on-failure' }
})
