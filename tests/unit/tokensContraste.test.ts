import { readdirSync, readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

const RAIZ = resolve(process.cwd(), 'src')
const CSS = readFileSync(join(RAIZ, 'app/styles/main.css'), 'utf-8')

function bloque(selector: string): Record<string, string> {
  const inicio = CSS.indexOf(`${selector} {`)
  const cuerpo = CSS.slice(inicio, CSS.indexOf('\n}', inicio))
  return Object.fromEntries(
    [...cuerpo.matchAll(/--([a-z-]*color-dm-[a-z0-9-]+):\s*(#[0-9a-f]{6})/g)].map((m) => [
      m[1]!,
      m[2]!,
    ]),
  )
}

const OSCURO = bloque('@theme')
const TEMAS = { oscuro: OSCURO, claro: { ...OSCURO, ...bloque("[data-theme='light']") } }

const canales = (hex: string): number[] => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))
/** Color resultante de pintar `encima` con opacidad `alfa` sobre `debajo`. */
const mezclar = (encima: string, debajo: string, alfa: number): number[] =>
  canales(encima).map((v, i) => v * alfa + canales(debajo)[i]! * (1 - alfa))

function luminancia(rgb: number[]): number {
  const [r, g, b] = rgb.map((v) => {
    const c = v / 255
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!
}

/** Relación de contraste WCAG 2.1 (criterio 1.4.3). */
function contraste(a: number[], b: number[]): number {
  const [clara, oscura] = [luminancia(a), luminancia(b)].sort((x, y) => y - x)
  return (clara! + 0.05) / (oscura! + 0.05)
}

function archivos(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory()
      ? archivos(join(dir, e.name))
      : /\.(vue|ts)$/.test(e.name)
        ? [join(dir, e.name)]
        : [],
  )
}

describe('tokens de color', () => {
  it('toda clase dm-* usada en src tiene su token en el tema', () => {
    const usados = new Set<string>()
    for (const ruta of archivos(RAIZ)) {
      const patron =
        /\b(?:bg|text|border|ring|fill|stroke|from|to|via)-dm-([a-z0-9]+(?:-[a-z0-9]+)*)/g
      for (const m of readFileSync(ruta, 'utf-8').matchAll(patron)) usados.add(m[1]!)
    }
    const faltantes = [...usados].filter((t) => !CSS.includes(`--color-dm-${t}:`))
    expect(faltantes).toEqual([])
  })

  describe.each(Object.entries(TEMAS))('contraste AA en tema %s', (_nombre, tema) => {
    const color = (token: string, prefijo = ''): string =>
      tema[`${prefijo}color-dm-${token}`] ?? tema[`color-dm-${token}`]!

    it.each(['primary', 'accent', 'success', 'warning', 'danger', 'dato'])(
      'el texto %s se lee sobre las superficies y sobre su propio fondo tenue',
      (token) => {
        const texto = canales(color(token, 'text-'))
        for (const superficie of ['surface-0', 'surface-1']) {
          const base = color(superficie)
          expect(contraste(texto, canales(base))).toBeGreaterThanOrEqual(4.5)
          const tenue = mezclar(color(token, 'background-'), base, 0.2)
          expect(contraste(texto, tenue)).toBeGreaterThanOrEqual(4.5)
        }
      },
    )

    it('el texto atenuado se lee sobre los fondos de página', () => {
      for (const fondo of ['bg-0', 'bg-1', 'surface-0', 'surface-1', 'surface-2']) {
        const relacion = contraste(canales(color('text-muted')), canales(color(fondo)))
        expect(relacion, fondo).toBeGreaterThanOrEqual(4.5)
      }
    })

    it('los botones primario y de peligro contrastan con su texto', () => {
      const primario = contraste(canales(color('on-primary')), canales(color('primary')))
      const peligro = contraste(canales('#ffffff'), canales(color('danger', 'background-')))
      expect(primario).toBeGreaterThanOrEqual(4.5)
      expect(peligro).toBeGreaterThanOrEqual(4.5)
    })
  })
})
