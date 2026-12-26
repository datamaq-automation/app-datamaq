import { expect, test, type Page } from '@playwright/test'

import { medirDesborde } from './soporte/auditoria'
import { caso, DISPOSITIVO_ID, simularApi } from './soporte/mocksApi'

test.skip(({ viewport }) => (viewport?.width ?? 0) < 1000, 'El ancho lo fija el propio test')
test.beforeEach(({ page }) => page.setViewportSize({ width: 360, height: 780 }))

function pedidosDeCaso(page: Page): unknown[] {
  const cuerpos: unknown[] = []
  page.on('request', (r) => {
    if (r.method() === 'POST' && r.url().endsWith('/asistencia/casos'))
      cuerpos.push(r.postDataJSON())
  })
  return cuerpos
}

test('de una alarma al caso, en 360 px y con un doble toque', async ({ page }, info) => {
  const pedidos = pedidosDeCaso(page)
  await simularApi(page)
  await page.goto('/plantas/planta-alfa')
  await page.locator('[data-test="asistencia-alarma"]').click()

  await expect(page.getByRole('radio', { name: 'Tengo una alarma' })).toBeChecked()
  await expect(page.getByLabel('Equipo')).toHaveValue(DISPOSITIVO_ID)
  expect(await medirDesborde(page)).toBe(0)
  await page.screenshot({ path: info.outputPath('1-elegir.png'), fullPage: true })

  await page.getByRole('button', { name: 'Revisar' }).click()
  await expect(page.getByRole('heading', { name: 'Qué encontramos' })).toBeFocused()
  await expect(page.getByText('Hora del dato: 17/08')).toBeVisible()
  await page.getByLabel('Contanos qué pasa').fill('No veo el consumo')
  expect(await medirDesborde(page)).toBe(0)
  await page.screenshot({ path: info.outputPath('2-resultado.png') })

  await page.getByRole('button', { name: 'Pedir asistencia' }).dblclick()
  await expect(page).toHaveURL(/\/asistencia\/casos\/caso-1$/)
  await expect(
    page.getByText('Recibimos tu pedido. Te respondemos dentro de un día hábil.'),
  ).toBeVisible()
  expect(pedidos).toHaveLength(1)
  expect(await medirDesborde(page)).toBe(0)
  await page.screenshot({ path: info.outputPath('3-caso.png') })
})

test('con teclado, desde el menú hasta el caso', async ({ page }) => {
  await simularApi(page)
  await page.goto('/asistencia/pedidos?planta=planta-alfa')
  await page.getByRole('radio').first().focus()
  await page.keyboard.press('ArrowDown')
  await expect(page.getByRole('radio', { name: 'Una medición no parece' })).toBeChecked()
  await page.keyboard.press('Tab')
  await expect(page.getByLabel('Equipo')).toBeFocused()
  await page.keyboard.press('Tab')
  await page.keyboard.press('Enter')
  await expect(page.getByRole('heading', { name: 'Qué encontramos' })).toBeFocused()
  await page.keyboard.press('Tab')
  await page.keyboard.type('No coincide con el tablero')
  await page.keyboard.press('Tab')
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL(/\/asistencia\/casos\/caso-1$/)
})

test('un equipo sin datos nuevos ofrece asistencia con el motivo elegido', async ({ page }) => {
  await simularApi(page, 'obsoleto')
  await page.goto(`/plantas/planta-alfa/dispositivos/${DISPOSITIVO_ID}`)
  await page.locator('[data-test="asistencia-sin-datos"]').click()
  await expect(page.getByRole('radio', { name: 'No llegan datos' })).toBeChecked()
  await expect(page.getByLabel('Equipo')).toHaveValue(DISPOSITIVO_ID)
})

test('el enlace del correo pasa por el login y vuelve al caso', async ({ page }) => {
  await simularApi(page)
  let conSesion = false
  await page.route('**/api/v1/auth/me', (route) =>
    conSesion ? route.fallback() : route.fulfill({ status: 401, json: { detail: 'sin_sesion' } }),
  )
  await page.route('**/api/v1/auth/login', (route) => {
    conSesion = true
    return route.fulfill({ json: { token: 't', expira_en: '2099-01-01T00:00:00Z' } })
  })
  await page.goto('/asistencia/casos/caso-1')
  await expect(page).toHaveURL(/\/login\?redirect=/)
  await page.locator('input').first().fill('cliente@ejemplo.test')
  await page.locator('input[type="password"]').fill('clave-de-prueba')
  await page.locator('button[type="submit"]').click()
  await expect(page).toHaveURL((url) => url.pathname === '/asistencia/casos/caso-1')
  await expect(page.getByText(caso.descripcion)).toBeVisible()
  await expect(page.getByText('Recibimos tu pedido')).toBeHidden()
})
