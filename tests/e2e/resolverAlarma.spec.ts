import { expect, test } from '@playwright/test'

import { medirDesborde, violacionesGraves } from './soporte/auditoria'
import { simularApi } from './soporte/mocksApi'

test('en el teléfono una alarma se resuelve con confirmación, y un doble toque no la cierra', async ({
  page,
}, info) => {
  test.skip(info.project.name !== 'chromium', 'El ancho lo fija el propio test')
  await simularApi(page)
  let resueltas = 0
  await page.route('**/api/v1/alertas/*/resolver', async (route) => {
    resueltas += 1
    if (resueltas === 1) return route.fulfill({ status: 500, json: { detail: 'error_interno' } })
    return route.fulfill({
      json: {
        id: 1,
        dispositivo_id: 'x',
        tipo_alerta: 'factor_potencia',
        severidad: 'alta',
        mensaje: 'Factor de potencia bajo',
        esta_resuelta: true,
        disparada_en: '2026-08-17T22:00:00-03:00',
        resuelta_en: '2026-08-17T23:00:00-03:00',
      },
    })
  })

  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/plantas/planta-alfa')
  const resolver = page.locator('[data-test="resolver-alarma"]')
  await expect(page.locator('[data-test="alarmas-activas"] li')).toHaveCount(1)
  await expect(resolver).toBeHidden()

  await page.setViewportSize({ width: 360, height: 780 })
  const caja = await resolver.boundingBox()
  expect(Math.min(caja!.width, caja!.height)).toBeGreaterThanOrEqual(48)
  await page.screenshot({ path: info.outputPath('1-fila.png') })

  await page.mouse.dblclick(caja!.x + caja!.width / 2, caja!.y + caja!.height / 2)
  await expect(page.getByText('¿Resolver para toda la planta?')).toBeVisible()
  expect(resueltas).toBe(0)
  expect(await medirDesborde(page)).toBe(0)
  expect(await violacionesGraves(page)).toEqual([])
  await page.screenshot({ path: info.outputPath('2-confirmar.png') })

  // Con teclado: el foco arranca en «No»; «Sí» está antes.
  await page.locator('[data-test="resolver-no"]').focus()
  await page.keyboard.press('Shift+Tab')
  await page.keyboard.press('Enter')
  await expect(page.getByText('No se pudo resolver.')).toBeVisible()
  await page.locator('[data-test="resolver-si"]').click()
  await expect(page.getByText('Alarma resuelta.')).toBeVisible()
  await expect(page.getByText('Sin alarmas activas')).toBeVisible()
  expect(resueltas).toBe(2)
})
