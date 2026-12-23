import { expect, test } from '@playwright/test'

import { medirDesborde, violacionesGraves } from './soporte/auditoria'
import { simularApi } from './soporte/mocksApi'

/** #328: la calibración cambia lo que se mide y la edita solo DataMaq. */
for (const rol of ['superadmin', 'admin', 'operador'] as const) {
  test(`${rol}: configurar un medidor`, async ({ page }, info) => {
    const calibra = rol === 'superadmin'
    await simularApi(page, 'normal', { rol })
    let enviado: Record<string, unknown> = {}
    await page.route('**/api/v1/dispositivos/*', (route) => {
      if (route.request().method() !== 'PATCH') return route.fallback()
      enviado = route.request().postDataJSON() as Record<string, unknown>
      return route.fulfill({ status: 403, json: { detail: 'permiso_insuficiente' } })
    })

    await page.goto('/dispositivos')
    await page.locator('[data-test="btn-configurar-dispositivo"]').first().click()
    const modal = page.getByRole('dialog', { name: 'Configuración de Medidor' })
    await expect(modal.getByLabel('Invertir TI (180°)')).toHaveCount(calibra ? 1 : 0)
    await expect(modal.getByRole('combobox', { name: 'Fases con TI' })).toHaveCount(calibra ? 1 : 0)
    if (!calibra) await expect(modal.getByText('Lo configura DataMaq.')).toBeVisible()
    await page.screenshot({ path: info.outputPath(`${rol}.png`) })

    const nombre = modal.locator('[data-test="input-nombre-medidor"]')
    await modal.getByRole('button', { name: 'Guardar Cambios' }).click()
    await expect(modal.getByRole('alert')).toHaveText('No hay cambios para guardar.')
    await expect(modal.getByRole('alert')).toBeInViewport({ ratio: 1 })
    await nombre.fill('Medidor renombrado')
    await modal.getByRole('button', { name: 'Guardar Cambios' }).click()
    await expect(modal.getByRole('alert')).toContainText('No tenés permiso para hacer este cambio')
    await expect(modal.getByRole('alert')).toBeInViewport({ ratio: 1 })
    await expect(nombre).toHaveValue('Medidor renombrado')
    expect(enviado).toEqual({ nombre: 'Medidor renombrado' })

    expect(await medirDesborde(page)).toBe(0)
    expect(await violacionesGraves(page)).toEqual([])
    await page.screenshot({ path: info.outputPath(`${rol}-403.png`) })
  })
}

test('superadmin: la inversión de TI lleva motivo y confirmación', async ({ page }, info) => {
  await simularApi(page, 'normal', { rol: 'superadmin' })
  let enviado: unknown = null
  await page.route('**/api/v1/dispositivos/*/calibracion', (route) => {
    enviado = route.request().postDataJSON()
    return route.fulfill({ json: { invertido: true, orden_fases: null } })
  })
  await page.goto('/dispositivos')
  await page.locator('[data-test="btn-configurar-dispositivo"]').first().click()
  const seccion = page.getByRole('region', { name: 'Calibración de los TI' })
  await seccion.getByLabel('Invertir TI (180°)').check()
  await seccion.getByLabel('Motivo del cambio').fill('TI montado al revés')
  await page.screenshot({ path: info.outputPath('editar.png') })
  await seccion.getByRole('button', { name: 'Revisar cambio' }).click()
  await expect(seccion).toContainText('Antes: Sin invertir. Ahora: Invertido (180°).')
  await expect(seccion.getByRole('heading', { name: /Guardar este cambio/ })).toBeFocused()
  expect(enviado).toBeNull()
  expect(await medirDesborde(page)).toBe(0)
  expect(await violacionesGraves(page)).toEqual([])
  await page.screenshot({ path: info.outputPath('confirmar.png') })

  await seccion.getByRole('button', { name: 'Confirmar y guardar' }).click()
  await expect(seccion.getByRole('status')).toHaveText('Calibración guardada.')
  expect(enviado).toEqual({ motivo: 'TI montado al revés', invertido: true })
  await expect(seccion.getByLabel('Invertir TI (180°)')).toBeChecked()
})
