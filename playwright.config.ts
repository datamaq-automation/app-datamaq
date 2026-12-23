import { defineConfig, devices } from '@playwright/test'

// Chromium ya instalado en la máquina, para no descargar el que pide esta versión de Playwright.
const executablePath = process.env.PLAYWRIGHT_CHROMIUM

// Servidor ya levantado en otro puerto (p. ej. un worktree); sin la variable se usa `npm run dev`.
const baseURL = process.env.PLAYWRIGHT_BASE_URL ?? 'http://localhost:5173'

export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  timeout: 30_000,
  use: {
    baseURL,
    trace: 'on-first-retry',
    ...(executablePath ? { launchOptions: { executablePath } } : {}),
  },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    { name: 'mobile-chrome', use: { ...devices['Pixel 5'] } },
  ],
  webServer: process.env.PLAYWRIGHT_BASE_URL
    ? undefined
    : [
        { command: 'npm run dev', port: 5173, reuseExistingServer: !process.env.CI },
        // Las vistas por rol están apagadas por defecto: su spec usa un servidor con la variable encendida.
        {
          command: 'npm run dev -- --port 5174 --strictPort',
          port: 5174,
          env: { VITE_FEATURE_VISTAS_POR_ROL: 'true' },
          reuseExistingServer: !process.env.CI,
        },
      ],
})
