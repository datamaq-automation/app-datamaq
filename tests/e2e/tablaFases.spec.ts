import { expect, test, type Page } from '@playwright/test'

import { DISPOSITIVO_ID, lectura, simularApi } from './soporte/mocksApi'

const RUTA = `/plantas/planta-alfa/dispositivos/${DISPOSITIVO_ID}`
const MEDICIONES = [
  'tension',
  'corriente',
  'potencia-activa',
  'potencia-reactiva',
  'factor-potencia',
]

/** Peor caso de ancho: ángulo ϕ, corrección por software y TI duplicado, además del valor. */
async function simularFilasCargadas(page: Page): Promise<void> {
  await simularApi(page)
  await page.route('**/telemetria/latest/**', async (route) => {
    const base = lectura(Date.now())
    const instantanea = {
      ...base,
      phi_total_grados: -121.4,
      fase_r: {
        ...base.fase_r,
        net_active_power_W: -128_400,
        phi_grados: -158.3,
        angulo_correccion: -60,
        duplicado_con_fase: 'S',
      },
      fase_s: { ...base.fase_s, phi_grados: 159.9, angulo_correccion: 60 },
    }
    await route.fulfill({ json: { device_id: DISPOSITIVO_ID, instantanea, energia: null } })
  })
}

/** Celdas cuyo contenido queda, aunque sea en parte, fuera del marco visible de la tabla. */
async function celdasRecortadas(page: Page): Promise<string[]> {
  return page.getByRole('region', { name: 'Mediciones por fase' }).evaluate((region, medidas) => {
    const marco = region.getBoundingClientRect()
    return ['R', 'S', 'T', 'N'].flatMap((fila) =>
      medidas.flatMap((medida) => {
        const id = `${medida}-${fila}`
        const celda = region.querySelector(`[data-test="${id}"]`)?.closest('td')
        if (!celda) return [`${id}: no existe`]
        const rango = document.createRange()
        rango.selectNodeContents(celda)
        const caja = rango.getBoundingClientRect()
        const cabe = caja.width > 0 && caja.left >= marco.left - 1 && caja.right <= marco.right + 1
        return cabe ? [] : [`${id}: ${Math.round(caja.right - marco.right)} px afuera`]
      }),
    )
  }, MEDICIONES)
}

test.describe('Tabla de fases (specs/mejora-uiux-integral.md)', () => {
  test.use({ testIdAttribute: 'data-test' })

  for (const filas of ['habituales', 'cargadas'] as const) {
    test(`en 360 px muestra todas las mediciones sin deslizar (filas ${filas})`, async ({
      page,
    }) => {
      await (filas === 'cargadas' ? simularFilasCargadas(page) : simularApi(page))
      await page.setViewportSize({ width: 360, height: 780 })
      await page.goto(RUTA)
      const region = page.getByRole('region', { name: 'Mediciones por fase' })
      await expect(region.getByTestId('potencia-activa-R')).toContainText(/W$/)

      expect(await celdasRecortadas(page)).toEqual([])
      // Potencia y FP totales encabezan la lectura; el resto de los totales va debajo de la tabla.
      const totales = ['tension-total', 'potencia-reactiva-total']
      if (filas === 'cargadas') totales.push('phi-total') // la lectura habitual no trae ángulo
      for (const total of totales) {
        const caja = await page.locator(`[data-test="${total}"]`).boundingBox()
        expect(caja && caja.x >= 0 && caja.x + caja.width <= 360, total).toBe(true)
      }
      expect(await region.evaluate((el) => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(0)
      const dir = process.env.CAPTURAS_DIR
      if (dir) await region.screenshot({ path: `${dir}/tabla-fases-${filas}-360.png` })
    })
  }

  test('en 360 px cada valor lleva su rótulo y sigue siendo una tabla accesible', async ({
    page,
  }) => {
    await simularApi(page)
    await page.setViewportSize({ width: 360, height: 780 })
    await page.goto(RUTA)
    const tabla = page.getByRole('region', { name: 'Mediciones por fase' }).getByRole('table')
    await expect(tabla.getByRole('columnheader')).toHaveCount(6)
    await expect(tabla.getByRole('row')).toHaveCount(5)

    const rotulo = await tabla
      .getByTestId('factor-potencia-S')
      .evaluate((el) => getComputedStyle(el, '::before').content)
    expect(rotulo).toContain('FP')
  })

  test('con la tarjeta angosta de tablet y notebook tampoco esconde filas', async ({ page }) => {
    await simularFilasCargadas(page)
    for (const ancho of [768, 1024, 1280, 1440]) {
      await page.setViewportSize({ width: ancho, height: 900 })
      await page.goto(RUTA)
      const region = page.getByRole('region', { name: 'Mediciones por fase' })
      await expect(region.getByTestId('potencia-activa-R')).toContainText(/W$/)
      // `toPass`: los gráficos y la grilla terminan de acomodarse tras el primer dibujo.
      await expect(async () => {
        const oculto = await region.evaluate((el) => ({
          horizontal: el.scrollWidth - el.clientWidth,
          vertical: el.scrollHeight - el.clientHeight,
        }))
        expect(oculto, `en ${ancho} px`).toEqual({ horizontal: 0, vertical: 0 })
      }).toPass({ timeout: 3_000 })
    }
  })

  test('en escritorio conserva una fila por fase con encabezados a la vista', async ({ page }) => {
    await simularApi(page)
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto(RUTA)
    const region = page.getByRole('region', { name: 'Mediciones por fase' })
    const tension = await region.getByTestId('tension-R').boundingBox()
    const potencia = await region.getByTestId('potencia-activa-R').boundingBox()
    expect(potencia?.y).toBe(tension?.y)
    const encabezado = await region.getByRole('columnheader', { name: 'FP' }).boundingBox()
    expect(encabezado?.height).toBeGreaterThan(10)
  })
})
