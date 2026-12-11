import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './tests',
  timeout: 30_000,
  fullyParallel: false,
  workers: 2,
  reporter: 'list',
  outputDir: '.artifacts/test-results',
  use: {
    baseURL: 'http://127.0.0.1:5173',
    viewport: { width: 1440, height: 960 },
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    // Permite apontar um Chrome já instalado: PW_CHROME=/caminho/do/chrome
    launchOptions: process.env.PW_CHROME ? { executablePath: process.env.PW_CHROME } : {},
  },
  webServer: [
    {
      // Testes de interface usam o login de demonstração, sem banco.
      command: 'npm run dev -- --host 127.0.0.1 --port 5173 --strictPort',
      url: 'http://127.0.0.1:5173',
      reuseExistingServer: true,
      env: { VITE_AUTH_MODE: 'demo', VITE_SYNC_ENABLED: 'false' },
      timeout: 60_000,
    },
    {
      // Testes de sincronização: login de servidor com /api simulada (tests/sync.spec.ts).
      command: 'npm run dev -- --host 127.0.0.1 --port 5174 --strictPort',
      url: 'http://127.0.0.1:5174',
      reuseExistingServer: true,
      env: { VITE_AUTH_MODE: 'servidor', VITE_SYNC_ENABLED: 'true' },
      timeout: 60_000,
    },
  ],
});