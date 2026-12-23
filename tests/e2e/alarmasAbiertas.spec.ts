import { expect, test } from '@playwright/test'

import { medirDesborde } from './soporte/auditoria'
import { DISPOSITIVO_ID, simularApi } from './soporte/mocksApi'

const abiertas = Array.from({ length: 8 }, (_, i) => ({
  id: i + 1,
  dispositivo_id: DISPOSITIVO_ID,
  tipo_alerta: 'factor_potencia',
  severidad: i === 0 ? 'alta' : 'media',
  mensaje: `Factor de potencia bajo en el tablero general ${i + 1}`,
  esta_resuelta: false,
  disparada_en: '2025-12-14T17:25:00Z',
  resuelta_en: null,
}))

/** specs/ui-por-rol.md, regla 1: toda alarma abierta se alcanza, y con su fecha. */
test('las alarmas abiertas se ven todas, con fecha, en escritorio y en el teléfono', async ({
  page,
}, info) => {
  test.skip(info.project.name !== 'chromium', 'El ancho lo fija el propio test')
  await simularApi(page)
  await page.route('**/api/v1/alertas?*', (route) => route.fulfill({ json: abiertas }))

  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/plantas/planta-alfa')
  const lista = page.locator('[data-test="alarmas-activas"]')
  await expect(lista.getByText('14/12/2025 14:25').first()).toBeVisible()
  await expect(lista.getByText('y 5 más en Notificaciones')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Ver 5 más' })).toBeHidden()

  await page.locator('[data-test="boton-notificaciones"]').click()
  const panel = page.locator('[data-test="menu-notificaciones-panel"]')
  await expect(panel.getByRole('button', { name: 'Resolver' })).toHaveCount(8)
  await panel.getByText('tablero general 8').scrollIntoViewIfNeeded()
  await expect(panel.getByText('tablero general 8')).toBeInViewport()
  // El mensaje se lee entero: desde acá se resuelve.
  const cortado = await panel
    .getByText('tablero general 8')
    .evaluate((el) => el.scrollWidth > el.clientWidth && getComputedStyle(el).overflow === 'hidden')
  expect(cortado).toBe(false)
  await page.screenshot({ path: info.outputPath('escritorio.png') })

  // El teléfono no tiene el panel: la lista se abre en el lugar.
  await page.setViewportSize({ width: 360, height: 780 })
  await expect(lista.getByText('más en Notificaciones')).toBeHidden()
  await page.getByRole('button', { name: 'Ver 5 más' }).click()
  await expect(lista.getByRole('listitem')).toHaveCount(8)
  expect(await medirDesborde(page)).toBe(0)
  await page.screenshot({ path: info.outputPath('telefono.png') })
})

/** #327: el aviso de no abrir el tablero no sirve si hay que desplazarse para leerlo. */
test('una alarma larga se lee entera en 1366 px y en 390 px, con la severidad en español', async ({
  page,
}, info) => {
  test.skip(info.project.name !== 'chromium', 'El ancho lo fija el propio test')
  const aviso = 'No abras el tablero: eso lo hace solo personal electricista habilitado.'
  // El texto más largo de telemetry (`evaluador_anomalias_fases.py`).
  const mensaje = `Posible cruce de Transformador de Corriente (TI) en Fase R: FP=0.12 anormalmente bajo con I=125.4A mientras las otras fases registran FP promedio=0.95. Si se repite, avisanos. ${aviso}`
  await simularApi(page)
  await page.route('**/api/v1/alertas?*', (route) =>
    route.fulfill({
      json: [
        { ...abiertas[0], tipo_alerta: 'CRUCE_TI_FASE', severidad: 'CRITICAL', mensaje },
        { ...abiertas[1], severidad: 'WARNING' },
      ],
    }),
  )

  await page.setViewportSize({ width: 1366, height: 768 })
  await page.goto('/plantas/planta-alfa')
  await page.locator('[data-test="boton-notificaciones"]').click()
  const fila = page.locator('[data-test="notificacion"]').first()
  await expect(fila).toBeInViewport({ ratio: 1 })
  await expect(fila).toContainText('Crítica')
  await expect(fila).not.toContainText('CRITICAL')
  const anchos = await fila.evaluate((el) => {
    const { paddingLeft, paddingRight } = getComputedStyle(el)
    return {
      texto: el.querySelector('p')?.getBoundingClientRect().width ?? 0,
      disponible: el.clientWidth - parseFloat(paddingLeft) - parseFloat(paddingRight),
    }
  })
  expect(anchos.texto).toBeCloseTo(anchos.disponible, 0)
  await page.screenshot({ path: info.outputPath('campana-1366.png') })

  // El teléfono no tiene ese panel: la misma alarma se lee en el Dashboard.
  await page.setViewportSize({ width: 390, height: 844 })
  const enLista = page.locator('[data-test="alarmas-activas"]').getByRole('listitem').first()
  await expect(enLista).toContainText('Crítica')
  await expect(enLista).toContainText(aviso)
  await expect(enLista).toBeInViewport({ ratio: 1 })
  expect(await medirDesborde(page)).toBe(0)
  await page.screenshot({ path: info.outputPath('alarma-390.png') })
})
