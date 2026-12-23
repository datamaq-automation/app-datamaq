import { expect, test } from '@playwright/test'

import { ANCHOS, medirDesborde, violacionesGraves } from './soporte/auditoria'
import { PANTALLAS, simularApi, type Escenario } from './soporte/mocksApi'

/**
 * Auditoría automática de UI/UX (specs/mejora-uiux-integral.md): sin desborde horizontal y sin
 * violaciones axe serias o críticas (WCAG 2.1 A/AA) en los tres anchos y en cada estado.
 * `CAPTURAS_DIR` guarda además una captura por caso.
 */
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

        expect
          .soft(await medirDesborde(page), `desborde horizontal en ${ancho}px`)
          .toBeLessThanOrEqual(0)
        expect.soft(await violacionesGraves(page), `violaciones axe en ${ancho}px`).toEqual([])
      }
    })
  }
}
