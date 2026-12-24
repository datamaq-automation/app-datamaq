import { expect, test, type Page } from '@playwright/test'

import { resolverPuertos } from '../../scripts/puertos.mjs'
import { ANCHOS, medirDesborde, violacionesGraves } from './soporte/auditoria'
import { PANTALLAS, simularApi } from './soporte/mocksApi'

/**
 * Vistas por rol (specs/ui-por-rol.md) con VITE_FEATURE_VISTAS_POR_ROL encendida. La API simulada
 * responde facturas y costos a los tres roles: prueba que la pantalla del técnico no los muestra
 * aunque lleguen. `CAPTURAS_DIR` guarda una captura del inicio de cada rol por ancho.
 */
test.use({
  baseURL: process.env.PLAYWRIGHT_BASE_URL_ROLES ?? `http://localhost:${resolverPuertos().roles}`,
})
test.skip(({ viewport }) => (viewport?.width ?? 0) < 1000, 'El ancho lo fija el propio test')

const PLANTA = '/plantas/planta-alfa'
const IMPORTE = /\$|\bARS\b/
const menu = (page: Page) => page.getByRole('navigation').first().getByRole('link').allInnerTexts()

const ROLES = [
  {
    rol: 'operador',
    inicio: new RegExp(`${PLANTA}/dispositivos/`),
    titulo: 'Dashboard',
    menu: ['Dashboard', 'Unifilar', 'Máquinas', 'Dispositivos', 'Asistencia técnica'],
  },
  {
    rol: 'admin',
    inicio: new RegExp(`${PLANTA}/nodos/`),
    titulo: 'Resumen',
    menu: ['Resumen', 'Facturas', 'Desglose', 'Asistencia técnica'],
  },
  {
    rol: 'superadmin',
    inicio: /\/plantas$/,
    titulo: 'Plantas',
    menu: [
      'Plantas',
      'Dashboard',
      'Dispositivos',
      'Máquinas',
      'Desglose',
      'Unifilar',
      'Facturas',
      'Asistencia técnica',
    ],
  },
] as const

for (const caso of ROLES) {
  test(`${caso.rol}: inicio y menú propios, accesibles y sin desborde`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.setViewportSize({ width: 1440, height: 900 })
    await simularApi(page, 'normal', { rol: caso.rol })
    await page.goto('/')
    await expect(page).toHaveURL(caso.inicio)
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(caso.titulo)
    await page.waitForLoadState('networkidle')
    expect((await menu(page)).map((t) => t.trim())).toEqual(caso.menu)

    for (const { ancho, alto } of ANCHOS) {
      await page.setViewportSize({ width: ancho, height: alto })
      await page.waitForTimeout(250)
      const dir = process.env.CAPTURAS_DIR
      if (dir) await page.screenshot({ path: `${dir}/${caso.rol}-${ancho}.png` })
      expect.soft(await medirDesborde(page), `desborde en ${ancho}px`).toBeLessThanOrEqual(0)
      expect.soft(await violacionesGraves(page), `axe en ${ancho}px`).toEqual([])
    }
  })
}

for (const { nombre, ruta } of PANTALLAS.filter((p) => !p.publica)) {
  test(`técnico: ${nombre} no muestra importes`, async ({ page }) => {
    await simularApi(page, 'normal', { rol: 'operador' })
    await page.goto(ruta)
    await page.locator('#contenido-principal > *').first().waitFor()
    await page.waitForLoadState('networkidle')
    expect(await page.locator('body').innerText()).not.toMatch(IMPORTE)
  })
}

test('técnico: escribir la URL de Facturas lo devuelve a su inicio', async ({ page }) => {
  const pedidos: string[] = []
  page.on('request', (r) => pedidos.push(r.url()))
  await simularApi(page, 'normal', { rol: 'operador' })
  await page.goto(`${PLANTA}/facturas`)
  await expect(page).toHaveURL(new RegExp(`${PLANTA}/dispositivos/`))
  expect(pedidos.filter((url) => /api.*(facturas-distribuidora|costo-estimado)/.test(url))).toEqual(
    [],
  )
})

test('las alarmas activas se ven también entrando directo a otra pantalla', async ({ page }) => {
  await simularApi(page, 'normal', { rol: 'operador' })
  await page.goto(`${PLANTA}/unifilar`)
  await expect(page.locator('[data-test="boton-notificaciones"]')).toContainText('1')
  await page.setViewportSize({ width: 360, height: 780 })
  await expect(page.getByRole('link', { name: '1 alarma' })).toBeVisible()
})

test('gerente: el costo se ve sin deslizar en 360 px y el detalle técnico recuerda que se abrió', async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 780 })
  await simularApi(page, 'normal', { rol: 'admin' })
  await page.goto('/')
  await expect(page.locator('[data-test="costo-total"]')).toBeInViewport()

  const detalle = page.getByRole('button', { name: 'Ver detalle técnico' })
  await expect(detalle).toHaveAttribute('aria-expanded', 'false')
  await detalle.click()
  await page.reload()
  await expect(detalle).toHaveAttribute('aria-expanded', 'true')
  await page.getByRole('link', { name: 'Unifilar' }).click()
  await expect(page).toHaveURL(`${PLANTA}/unifilar`)
})
