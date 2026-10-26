import { afterEach, describe, expect, it, vi } from 'vitest'

import { obtenerVersion } from '@/shared/utils/version'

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
