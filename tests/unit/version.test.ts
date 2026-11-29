import { afterEach, describe, expect, it, vi } from 'vitest'

import { obtenerVersion, REPO_CODIGO_FUENTE, urlCodigoFuente } from '@/shared/utils/version'

describe('obtenerVersion', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('devuelve fallback dev sin globals de build', () => {
    expect(obtenerVersion()).toEqual({ version: 'dev', rama: '', fechaBuild: '' })
  })

  it('lee __APP_VERSION__ del global de build', () => {
    vi.stubGlobal('__APP_VERSION__', 'abc1234')
    expect(obtenerVersion().version).toBe('abc1234')
  })

  it('lee __APP_BRANCH__ del global de build', () => {
    vi.stubGlobal('__APP_BRANCH__', 'develop')
    expect(obtenerVersion().rama).toBe('develop')
  })

  it('lee __APP_BUILD_DATE__ del global de build', () => {
    vi.stubGlobal('__APP_BUILD_DATE__', '2026-08-17T00:00:00.000Z')
    expect(obtenerVersion().fechaBuild).toBe('2026-08-17T00:00:00.000Z')
  })

  it('devuelve claves de tipo string', () => {
    vi.stubGlobal('__APP_VERSION__', 'v1')
    vi.stubGlobal('__APP_BRANCH__', 'feat/test')
    vi.stubGlobal('__APP_BUILD_DATE__', 'fecha')
    const resultado = obtenerVersion()
    expect(typeof resultado.version).toBe('string')
    expect(typeof resultado.rama).toBe('string')
    expect(typeof resultado.fechaBuild).toBe('string')
  })
})

describe('urlCodigoFuente (AGPL §13)', () => {
  it('apunta al árbol del commit desplegado cuando la versión es un hash', () => {
    expect(urlCodigoFuente('abc1234')).toBe(`${REPO_CODIGO_FUENTE}/tree/abc1234`)
  })

  it('acepta el hash completo de 40 caracteres', () => {
    const hash = 'a'.repeat(40)
    expect(urlCodigoFuente(hash)).toBe(`${REPO_CODIGO_FUENTE}/tree/${hash}`)
  })

  it('cae a la raíz del repositorio con versiones que no son un hash', () => {
    for (const version of ['dev', 'desconocido', '', 'abc12', 'ABC1234; rm']) {
      expect(urlCodigoFuente(version)).toBe(REPO_CODIGO_FUENTE)
    }
  })

  it('el repositorio es el de app-datamaq en GitHub', () => {
    expect(REPO_CODIGO_FUENTE).toBe('https://github.com/datamaq-automation/app-datamaq')
  })
})
