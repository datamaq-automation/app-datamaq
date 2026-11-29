import { execFileSync } from 'node:child_process'
import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const SCRIPT = join(process.cwd(), 'scripts', 'check_licencias.mjs')

function correr(paquetes: Record<string, unknown>): { codigo: number; salida: string } {
  const dir = mkdtempSync(join(tmpdir(), 'licencias-'))
  const lock = join(dir, 'package-lock.json')
  writeFileSync(lock, JSON.stringify({ lockfileVersion: 3, packages: { '': {}, ...paquetes } }))
  try {
    const salida = execFileSync('node', [SCRIPT, lock], { encoding: 'utf8', stdio: 'pipe' })
    return { codigo: 0, salida }
  } catch (error) {
    const e = error as { status: number; stdout: string; stderr: string }
    return { codigo: e.status, salida: e.stdout + e.stderr }
  }
}

describe('scripts/check_licencias.mjs', () => {
  it('pasa con dependencias de producción permisivas', () => {
    const r = correr({
      'node_modules/vue': { version: '3.5.0', license: 'MIT' },
      'node_modules/entities': { version: '7.0.1', license: 'BSD-2-Clause' },
      'node_modules/picocolors': { version: '1.1.1', license: 'ISC' },
    })
    expect(r.codigo).toBe(0)
    expect(r.salida).toContain('3 dependencias de producción')
  })

  it('ignora las dependencias de desarrollo, que no se distribuyen', () => {
    const r = correr({
      'node_modules/herramienta': { version: '1.0.0', license: 'SSPL-1.0', dev: true },
      'node_modules/opcional': { version: '1.0.0', license: 'SSPL-1.0', devOptional: true },
    })
    expect(r.codigo).toBe(0)
  })

  it('falla con una licencia de producción fuera de la lista y la nombra', () => {
    const r = correr({ 'node_modules/cerrado': { version: '2.0.0', license: 'SSPL-1.0' } })
    expect(r.codigo).toBe(1)
    expect(r.salida).toContain('cerrado@2.0.0')
    expect(r.salida).toContain('SSPL-1.0')
  })

  it('falla con un paquete de producción sin licencia declarada', () => {
    const r = correr({ 'node_modules/anonimo': { version: '0.1.0' } })
    expect(r.codigo).toBe(1)
    expect(r.salida).toContain('anonimo@0.1.0')
  })

  it('acepta expresiones OR con al menos una opción permitida', () => {
    const r = correr({ 'node_modules/dual': { version: '1.0.0', license: '(MIT OR CC0-1.0)' } })
    expect(r.codigo).toBe(0)
  })

  it('usa el nombre del paquete anidado, no la ruta completa', () => {
    const r = correr({
      'node_modules/a/node_modules/b': { version: '1.0.0', license: 'GPL-2.0-only' },
    })
    expect(r.codigo).toBe(1)
    expect(r.salida).toContain('b@1.0.0')
  })
})
