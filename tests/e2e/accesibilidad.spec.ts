import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'

import { PANTALLAS, simularApi, type Escenario } from './soporte/mocksApi'

/**
 * Auditoría automática de UI/UX (specs/mejora-uiux-integral.md): sin desborde horizontal y sin
 * violaciones axe serias o críticas (WCAG 2.1 A/AA) en los tres anchos y en cada estado.
 * `CAPTURAS_DIR` guarda además una captura por caso.
 */
const ANCHOS = [
  { ancho: 360, alto: 780 },
  { ancho: 768, alto: 1024 },
  { ancho: 1440, alto: 900 },
]
// Cada estado en el tema por defecto (oscuro), y el estado normal también en claro.
const CASOS: { escenario: Escenario; tema: 'oscuro' | 'claro' }[] = [
  { escenario: 'normal', tema: 'oscuro' },
  { escenario: 'normal', tema: 'claro' },
  { escenario: 'vacio', tema: 'oscuro' },
  { escenario: 'error', tema: 'oscuro' },
  { escenario: 'obsoleto', tema: 'oscuro' },
  { escenario: 'carga', tema: 'oscuro' },
]

for (const { nombre, ruta, publica } of PANTALLAS) {
  for (const { escenario, tema } of publica ? CASOS.slice(0, 2) : CASOS) {
    test(`${nombre} (${escenario}, tema ${tema}) es accesible y no desborda`, async ({
      page,
    }, info) => {
      test.skip(info.project.name !== 'chromium', 'El ancho lo fija el propio test')
      await page.emulateMedia({ reducedMotion: 'reduce' })
      await simularApi(page, escenario, { autenticado: !publica })
      await page.addInitScript((valor) => localStorage.setItem('datamaq.tema', valor), tema)
      await page.setViewportSize({ width: 1440, height: 900 })
      await page.goto(ruta)
      await page.locator('#contenido-principal > *').first().waitFor()
      await page.waitForLoadState(escenario === 'carga' ? 'load' : 'networkidle')

      for (const { ancho, alto } of ANCHOS) {
        await page.setViewportSize({ width: ancho, height: alto })
        await page.waitForTimeout(250)
        const dir = process.env.CAPTURAS_DIR
        if (dir)
          await page.screenshot({ path: `${dir}/${nombre}-${escenario}-${tema}-${ancho}.png` })

        const desborde = await page.evaluate(() => {
          const main = document.querySelector('main')
          return Math.max(
            document.documentElement.scrollWidth - window.innerWidth,
            main ? main.scrollWidth - main.clientWidth : 0,
          )
        })
        expect.soft(desborde, `desborde horizontal en ${ancho}px`).toBeLessThanOrEqual(0)

        const { violations } = await new AxeBuilder({ page })
          .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
          .analyze()
        const graves = violations
          .filter((v) => v.impact === 'serious' || v.impact === 'critical')
          .flatMap((v) =>
            v.nodes.map((n) => `${v.id}: ${n.target.join(' ')} ${n.html.slice(0, 160)}`),
          )
        expect.soft(graves, `violaciones axe en ${ancho}px`).toEqual([])
      }
    })
  }
}
