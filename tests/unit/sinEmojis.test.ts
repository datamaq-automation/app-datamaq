import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

/** Texto que llega a la pantalla: sin comentarios. `©` es puntuación, no un ícono. */
function visible(codigo: string): string {
  return codigo
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/(^|\s)\/\/.*$/gm, '')
    .replaceAll('©', '')
}

describe('íconos (specs/mejora-uiux-integral.md, hallazgo 26)', () => {
  it('ninguna pantalla usa emojis: se dibujan con BaseIcono', () => {
    const raiz = join(process.cwd(), 'src')
    const conEmoji = readdirSync(raiz, { recursive: true, encoding: 'utf8' })
      .filter((archivo) => /\.(vue|ts)$/.test(archivo))
      .filter((archivo) =>
        /\p{Extended_Pictographic}/u.test(visible(readFileSync(join(raiz, archivo), 'utf8'))),
      )
    expect(conEmoji).toEqual([])
  })
})
