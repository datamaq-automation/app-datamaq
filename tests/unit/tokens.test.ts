import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

const RUTA_CSS = resolve(process.cwd(), 'src/app/styles/main.css')

function leerCss(): string {
  return readFileSync(RUTA_CSS, 'utf-8')
}

describe('tema DataMaq (src/app/styles/main.css)', () => {
  it('define la paleta canónica --color-dm-*', () => {
    const css = leerCss()
    const tokens = [
      '--color-dm-bg-0',
      '--color-dm-primary',
      '--color-dm-accent',
      '--color-dm-success',
      '--color-dm-danger',
      '--color-dm-info',
      '--color-dm-text-0',
      '--color-dm-text-muted',
      '--color-dm-surface-0',
      '--color-dm-border-0',
    ]
    for (const token of tokens) {
      expect(css, `falta el token ${token}`).toContain(`${token}:`)
    }
  })

  it('fuerza el tema oscuro con color-scheme: dark', () => {
    expect(leerCss()).toContain('color-scheme: dark')
  })
})
