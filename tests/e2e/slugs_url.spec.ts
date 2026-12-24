import { expect, test } from '@playwright/test'

const UUID_PLANTA = '550e8400-e29b-41d4-a716-446655440000'
const SLUG_PLANTA = 'planta-alfa'

const plantaMock = {
  id: UUID_PLANTA,
  organizacion_id: 'org-1',
  nombre: 'Planta Principal Alfa',
  slug: SLUG_PLANTA,
  direccion: null,
  latitud: null,
  longitud: null,
  ubicacion_geografica: null,
  creado_en: '2026-08-17T12:00:00Z',
  actualizado_en: '2026-08-17T12:00:00Z',
}

const dispositivoMock = {
  id: 'dev-1',
  device_uid: 'aa:bb:cc:dd:ee:ff',
  nombre: 'Medidor Principal',
  modelo: 'SmartPlus',
  tipo_instalacion: 'CONSUMO',
  fases_con_ti: 'R,S,T',
  planta_id: UUID_PLANTA,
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

test.describe('Navegación y Resolución de Slugs en la URL (specs/done/slugs-legibles-en-url.md)', () => {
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

    await page.route('**/api/**/plantas*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify([plantaMock]),
      })
    })

    await page.route('**/api/**/dispositivos*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify([dispositivoMock]),
      })
    })

    await page.route('**/api/**/telemetria/**/latest', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({}),
      })
    })
  })

  test('1. Entrada en frío por slug carga el dashboard sin error 404', async ({ page }) => {
    await page.goto(`/plantas/${SLUG_PLANTA}/dispositivos/dev-1`)
    await expect(page).toHaveURL(new RegExp(`/plantas/${SLUG_PLANTA}/dispositivos/dev-1`))
    await expect(page.locator('body')).not.toContainText('404')
    await expect(page.locator('body')).not.toContainText('Planta no disponible')
  })

  test('2. Entrada histórica por UUID resuelve la planta y funciona como alias', async ({
    page,
  }) => {
    await page.goto(`/plantas/${UUID_PLANTA}/dispositivos/dev-1`)
    await expect(page).toHaveURL(new RegExp(`/plantas/${UUID_PLANTA}/dispositivos/dev-1`))
    await expect(page.locator('body')).not.toContainText('404')
  })

  test('3. Ruta legada raíz / redirige canónicamente hacia la ruta con slug', async ({ page }) => {
    await page.goto('/')
    await expect(page).toHaveURL(new RegExp(`/plantas/${SLUG_PLANTA}/`))
  })
})
