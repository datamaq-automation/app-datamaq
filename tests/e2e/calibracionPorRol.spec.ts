import { expect, test } from '@playwright/test'

import { medirDesborde, violacionesGraves } from './soporte/auditoria'
import { simularApi } from './soporte/mocksApi'

const CALIBRACION = ['tipo_instalacion', 'fases_con_ti', 'invertido', 'orden_fases']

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
    await nombre.fill('Medidor renombrado')
    await modal.getByRole('button', { name: 'Guardar Cambios' }).click()
    await expect(modal.getByRole('alert')).toContainText('No tenés permiso para hacer este cambio')
    await expect(modal.getByRole('alert')).toBeInViewport({ ratio: 1 })
    await expect(nombre).toHaveValue('Medidor renombrado')
    expect(enviado.nombre).toBe('Medidor renombrado')
    expect(CALIBRACION.filter((campo) => campo in enviado)).toEqual(calibra ? CALIBRACION : [])

    expect(await medirDesborde(page)).toBe(0)
    expect(await violacionesGraves(page)).toEqual([])
    await page.screenshot({ path: info.outputPath(`${rol}-403.png`) })
  })
}
