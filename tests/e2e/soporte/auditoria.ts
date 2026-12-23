import AxeBuilder from '@axe-core/playwright'
import type { Page } from '@playwright/test'

export const ANCHOS = [
  { ancho: 360, alto: 780 },
  { ancho: 768, alto: 1024 },
  { ancho: 1440, alto: 900 },
]

/** Píxeles de desborde horizontal de la página o del contenido principal. */
export function medirDesborde(page: Page): Promise<number> {
  return page.evaluate(() => {
    const main = document.querySelector('main')
    return Math.max(
      document.documentElement.scrollWidth - window.innerWidth,
      main ? main.scrollWidth - main.clientWidth : 0,
    )
  })
}

/** Violaciones axe serias o críticas (WCAG 2.1 A/AA). */
export async function violacionesGraves(page: Page): Promise<string[]> {
  const { violations } = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze()
  return violations
    .filter((v) => v.impact === 'serious' || v.impact === 'critical')
    .flatMap((v) => v.nodes.map((n) => `${v.id}: ${n.target.join(' ')} ${n.html.slice(0, 160)}`))
}

/** Elementos con borde y controles visibles del contenido, sin contar el menú. */
export function medirDensidad(page: Page): Promise<{ cajas: number; controles: number }> {
  return page.evaluate(() => {
    const raiz = document.querySelector('#contenido-principal') ?? document.body
    const visibles = (selector: string) =>
      [...raiz.querySelectorAll(selector)].filter((e) => {
        const r = e.getBoundingClientRect()
        return r.width > 1 && r.height > 1 && e.checkVisibility()
      })
    return {
      cajas: visibles('*').filter((e) => {
        const s = getComputedStyle(e)
        return parseFloat(s.borderTopWidth) > 0 && parseFloat(s.borderLeftWidth) > 0
      }).length,
      controles: visibles('button,a,select,input,[role=tab]').length,
    }
  })
}
