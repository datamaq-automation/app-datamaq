import { execFileSync, spawnSync } from 'node:child_process'
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  utimesSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { beforeEach, describe, expect, it } from 'vitest'

const PUBLICAR = resolve(process.cwd(), 'scripts/publicar_paquete.sh')
const HACE_40_DIAS = new Date(Date.now() - 40 * 24 * 3600 * 1000)

let origen: string
let destino: string

function escribir(dir: string, archivo: string, texto: string, fecha?: Date) {
  mkdirSync(join(dir, 'assets'), { recursive: true })
  writeFileSync(join(dir, archivo), texto)
  if (fecha) utimesSync(join(dir, archivo), fecha, fecha)
}

beforeEach(() => {
  const base = mkdtempSync(join(tmpdir(), 'publicar-'))
  origen = join(base, 'paquete')
  destino = join(base, 'sitio')
  escribir(origen, 'index.html', 'nuevo', HACE_40_DIAS)
  escribir(origen, 'assets/index-nuevo.js', 'nuevo', HACE_40_DIAS)
  escribir(destino, 'index.html', 'viejo')
  escribir(destino, 'assets/index-viejo.js', 'reciente')
  escribir(destino, 'assets/index-antiguo.js', 'antiguo', HACE_40_DIAS)
})

describe('scripts/publicar_paquete.sh', () => {
  it('publica un paquete de hace 40 días sin borrarlo y conserva los chunks recientes', () => {
    execFileSync(PUBLICAR, [origen, destino])
    expect(readFileSync(join(destino, 'index.html'), 'utf-8')).toBe('nuevo')
    expect(existsSync(join(destino, 'assets/index-nuevo.js'))).toBe(true)
    expect(existsSync(join(destino, 'assets/index-viejo.js'))).toBe(true)
    expect(existsSync(join(destino, 'assets/index-antiguo.js'))).toBe(false)
  })

  it('no escribe nada si el paquete está incompleto o el destino no es una ruta absoluta simple', () => {
    const vacio = mkdtempSync(join(tmpdir(), 'vacio-'))
    expect(spawnSync(PUBLICAR, [vacio, destino]).status).toBe(1)
    for (const malo of ['relativo/dist', '/', '/var/../etc', "/var/www'; id; '"]) {
      expect(spawnSync(PUBLICAR, [origen, malo]).status).toBe(1)
    }
    expect(readFileSync(join(destino, 'index.html'), 'utf-8')).toBe('viejo')
  })
})
