import { readdirSync, readFileSync } from 'node:fs'
import { join, relative, resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

const RAIZ = resolve(process.cwd(), 'src')
/** La documentación normativa sí nombra normas, y el texto legal del perfil no se toca. */
const EXCEPTUADOS = /Sge\w+\.vue$|NormativeCriteriaModal\.vue$|PerfilView\.vue$/

function vistas(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const ruta = join(dir, e.name)
    if (e.isDirectory()) return vistas(ruta)
    return e.name.endsWith('.vue') && !EXCEPTUADOS.test(e.name) ? [ruta] : []
  })
}

describe('textos de pantalla', () => {
  it('ninguna vista nombra normas ni siglas internas (ISA, IEC, NILM, OAuth, PKCE)', () => {
    const hallados = vistas(RAIZ).flatMap((ruta) => {
      const fuente = readFileSync(ruta, 'utf-8')
      const plantilla = fuente
        .slice(fuente.indexOf('<template>'))
        .replace(/<!--[\s\S]*?-->/g, '')
        .replace(/<style[\s\S]*/, '')
      return [...plantilla.matchAll(/\b(ISA(?:-[\d.]+)?|IEC|NILM|OAuth(?: 2\.0)?|PKCE)\b/g)].map(
        (m) => `${relative(RAIZ, ruta)}: ${m[0]}`,
      )
    })
    expect(hallados).toEqual([])
  })
})
