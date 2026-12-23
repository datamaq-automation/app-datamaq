import { expect, test } from '@playwright/test'

import { medirDensidad } from './soporte/auditoria'
import { simularApi } from './soporte/mocksApi'

/** Topes de densidad del Dashboard de planta (specs/ui-por-rol.md): evitan que se vuelva a cargar. */
test('el Dashboard de planta tiene pocos elementos y muestra la potencia sin deslizar', async ({
  page,
}, info) => {
  test.skip(info.project.name !== 'chromium', 'El ancho lo fija el propio test')
  await simularApi(page)
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/plantas/planta-alfa')
  await expect(page.getByText('38.10 kW').first()).toBeVisible()
  await page.waitForLoadState('networkidle')

  const { cajas, controles } = await medirDensidad(page)
  expect(cajas).toBeLessThanOrEqual(14)
  expect(controles).toBeLessThanOrEqual(9)

  await page.setViewportSize({ width: 360, height: 780 })
  await expect(page.getByText('38.10 kW').first()).toBeInViewport({ ratio: 1 })
  await expect(page.getByText('Factor de potencia bajo')).toBeInViewport()
})
