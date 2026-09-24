import { expect, test } from '@playwright/test'

const VIEWPORTS = [
  { name: 'mobile-360', width: 360, height: 780 },
  { name: 'mobile-390', width: 390, height: 844 },
  { name: 'tablet-768', width: 768, height: 1024 },
  { name: 'desktop-1280', width: 1280, height: 800 },
]

const dispositivoMock = {
  id: 'dev-1',
  device_uid: 'aa:bb:cc:dd:ee:ff',
  nombre: 'Medidor Principal',
  modelo: 'SmartPlus',
  tipo_instalacion: 'CONSUMO',
  fases_con_ti: 'R,S,T',
  planta_id: null,
  numero_serie: 'SN-001',
  version_hw: null,
  version_fw: null,
  ubicacion_tag: 'TGBT',
  esta_activo: true,
  estado: 'activo',
  visto_por_ultima_vez: null,
  creado_en: '2026-08-17T12:00:00Z',
  actualizado_en: '2026-08-17T12:00:00Z',
}

const plantaMock = {
  id: 'planta-1',
  organizacion_id: 'org-1',
  nombre: 'Planta Principal',
  ubicacion_geografica: null,
  creado_en: '2026-08-17T12:00:00Z',
  actualizado_en: '2026-08-17T12:00:00Z',
}

for (const viewport of VIEWPORTS) {
  test.describe(`Responsive en ${viewport.name}`, () => {
    test.use({ viewport: { width: viewport.width, height: viewport.height } })

    test.beforeEach(async ({ page }) => {
      await page.route('**/api/**/auth/me', async (route) => {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            usuario: 'operador',
            rol: 'operador',
            totp_enabled: false,
          }),
        })
      })

      await page.route('**/api/**/dispositivos', async (route) => {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify([dispositivoMock]),
        })
      })

      await page.route('**/api/**/plantas', async (route) => {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify([plantaMock]),
        })
      })
    })

    test('login no tiene scroll vertical', async ({ page }) => {
      await page.goto('/login')
      const tieneScroll = await page.evaluate(
        () => document.documentElement.scrollHeight > window.innerHeight,
      )
      expect(tieneScroll).toBe(false)
    })

    test('dashboard no desborda horizontalmente', async ({ page }) => {
      // Ruta canónica del Dashboard (planta y medidor en el path); `/` solo resuelve y redirige.
      await page.goto('/plantas/planta-1/dispositivos/dev-1')
      const desborda = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth,
      )
      expect(desborda).toBe(false)
    })

    test('tabla de dispositivos tiene scroll horizontal', async ({ page }) => {
      await page.goto('/dispositivos')
      const tabla = page.locator('.overflow-x-auto')
      await expect(tabla).toBeVisible()
    })
  })
}
