// Ujian automatik. Jalankan: npm install, kemudian npm test
import { defineConfig } from '@playwright/test'
export default defineConfig({
  testDir: 'tests',
  use: { baseURL: 'http://localhost:4174', launchOptions: process.env.CHROME ? { executablePath: process.env.CHROME } : {} },
  webServer: { command: 'python3 -m http.server 4174', port: 4174, reuseExistingServer: true },
})
