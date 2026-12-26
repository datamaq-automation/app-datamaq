import { expect, test, type Page } from '@playwright/test'

import { DISPOSITIVO_ID, simularApi } from './soporte/mocksApi'

const RUTA = `/plantas/planta-alfa/dispositivos/${DISPOSITIVO_ID}`

async function capturar(page: Page, nombre: string): Promise<void> {
  const dir = process.env.CAPTURAS_DIR
  if (dir) await page.screenshot({ path: `${dir}/${nombre}-360.png` })
}

test.describe('Selector de topología en 360 px (specs/mejora-uiux-integral.md)', () => {
  test.use({ testIdAttribute: 'data-test', viewport: { width: 360, height: 780 } })

  test('la lista distingue los tipos de nodo con íconos dibujados', async ({ page }) => {
    await simularApi(page)
    await page.goto(RUTA)
    await page.getByTestId('btn-abrir-topologia').click()
    const panel = page.getByTestId('panel-topologia')
    await expect(panel.getByTestId('btn-arbol-dispositivo')).toBeVisible()
    await capturar(page, 'topologia-lista')

    const iconos = await panel
      .locator('[data-icono]')
      .evaluateAll((els) => els.map((el) => el.getAttribute('data-icono')))
    expect(iconos).toEqual(['acometida', 'transformador', 'tablero', 'seccional'])
  })

  test('el diagrama ocupa el alto de sus niveles y no recorta nodos', async ({ page }) => {
    await simularApi(page)
    await page.goto(`${RUTA}?visualizacion=grafico`)
    await page.getByTestId('btn-abrir-topologia').click()
    const diagrama = page.getByTestId('panel-topologia').locator('svg:has(#mini-grid)')
    await expect(diagrama.locator('circle.stroke-2')).toBeVisible()
    await capturar(page, 'topologia-diagrama')

    const medidas = await diagrama.evaluate((svg) => {
      const marco = svg.getBoundingClientRect()
      const nodos = [...svg.querySelectorAll('g > circle')].map((c) => c.getBoundingClientRect())
      return {
        nodos: nodos.length,
        vacioAbajo: marco.bottom - Math.max(...nodos.map((n) => n.bottom)),
        recortados: nodos.filter((n) => n.top < marco.top || n.bottom > marco.bottom).length,
      }
    })
    expect(medidas.nodos).toBe(4)
    expect(medidas.recortados).toBe(0)
    expect(medidas.vacioAbajo).toBeLessThanOrEqual(32)
  })
})
