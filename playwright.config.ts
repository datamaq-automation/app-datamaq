import { defineConfig, devices } from '@playwright/test'

import { resolverPuertos } from './scripts/puertos.mjs'

// Cada worktree tiene sus puertos: con los de otro se probaría código ajeno sin aviso.
const puertos = resolverPuertos()
const reuseExistingServer = !process.env.CI && !puertos.esWorktree

// Chromium ya instalado en la máquina, para no descargar el que pide esta versión de Playwright.
const executablePath = process.env.PLAYWRIGHT_CHROMIUM

// Servidor ya levantado en otro puerto (p. ej. un worktree); sin la variable se usa `npm run dev`.
const baseURL = process.env.PLAYWRIGHT_BASE_URL ?? `http://localhost:${puertos.app}`

export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  // Sin reintentos, tampoco en el CI: un test inestable se arregla, no se tapa.
  retries: 0,
  timeout: 30_000,
  use: {
    baseURL,
    trace: 'retain-on-failure',
    ...(executablePath ? { launchOptions: { executablePath } } : {}),
  },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    { name: 'mobile-chrome', use: { ...devices['Pixel 5'] } },
  ],
  webServer: process.env.PLAYWRIGHT_BASE_URL
    ? undefined
    : [
        {
          command: `npm run dev -- --port ${puertos.app} --strictPort`,
          port: puertos.app,
          reuseExistingServer,
        },
        // Las vistas por rol están apagadas por defecto: su spec usa un servidor con la variable encendida.
        {
          command: `npm run dev -- --port ${puertos.roles} --strictPort`,
          port: puertos.roles,
          env: { VITE_FEATURE_VISTAS_POR_ROL: 'true' },
          reuseExistingServer,
        },
      ],
})
