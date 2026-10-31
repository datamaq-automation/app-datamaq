import { afterEach, describe, expect, it, vi } from 'vitest'

import { logDebug, logError, logInfo, logWarn } from '@/shared/utils/logger'

/** Fija el build (dev o prod) y el flag `datamaq_debug` para el caso. */
function fijarBuild(esDev: boolean, flagDebug: boolean): void {
  vi.stubEnv('DEV', esDev ? 'true' : '')
  if (flagDebug) localStorage.setItem('datamaq_debug', 'true')
  else localStorage.removeItem('datamaq_debug')
}

describe('shared/utils/logger', () => {
  afterEach(() => {
    vi.restoreAllMocks()
    vi.unstubAllEnvs()
    localStorage.removeItem('datamaq_debug')
  })

  it('logError llama console.error con prefijo+archivo, contexto y metadatos', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {})
    logError('http:error', { status: 404 })
    expect(spy.mock.calls.length).toBeGreaterThan(0)
    const [primerArg] = spy.mock.calls[0]!
    expect(primerArg).toMatch(/\[datamaq\].*:\d+/)
    expect(spy).toHaveBeenCalledWith(expect.any(String), 'http:error', {
      version: 'dev',
      status: 404,
    })
  })

  it('logError sin metadatos usa objeto vacío', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {})
    logError('auth:fallo')
    expect(spy.mock.calls.length).toBeGreaterThan(0)
    const [primerArg] = spy.mock.calls[0]!
    expect(primerArg).toMatch(/\[datamaq\].*:\d+/)
    expect(spy).toHaveBeenCalledWith(expect.any(String), 'auth:fallo', { version: 'dev' })
  })

  describe('logInfo: sale en dev y en producción, sin flag', () => {
    it('en build de desarrollo imprime con prefijo+archivo, contexto y metadatos', () => {
      fijarBuild(true, false)
      const spy = vi.spyOn(console, 'info').mockImplementation(() => {})
      logInfo('auth:restauracion:anonimo')
      expect(spy.mock.calls.length).toBeGreaterThan(0)
      const [primerArg] = spy.mock.calls[0]!
      expect(primerArg).toMatch(/\[datamaq\].*:\d+/)
      expect(spy).toHaveBeenCalledWith(expect.any(String), 'auth:restauracion:anonimo', {
        version: 'dev',
      })
    })

    it('en build de producción imprime aunque el flag datamaq_debug no esté activo', () => {
      fijarBuild(false, false)
      const spy = vi.spyOn(console, 'info').mockImplementation(() => {})
      logInfo('cargas:intervalo_corregido', { cargaId: 7 })
      expect(spy).toHaveBeenCalledWith(expect.any(String), 'cargas:intervalo_corregido', {
        version: 'dev',
        cargaId: 7,
      })
    })

    it('incluye la versión del build en los metadatos', () => {
      vi.stubGlobal('__APP_VERSION__', 'abc1234')
      fijarBuild(false, false)
      const spy = vi.spyOn(console, 'info').mockImplementation(() => {})
      logInfo('ws:parseo_inst_legacy_ok', { dispositivo_id: 1 })
      vi.unstubAllGlobals()
      expect(spy).toHaveBeenCalledWith(expect.any(String), 'ws:parseo_inst_legacy_ok', {
        version: 'abc1234',
        dispositivo_id: 1,
      })
    })
  })

  describe('logDebug: dev siempre; producción solo con el flag datamaq_debug', () => {
    it('en build de desarrollo imprime sin flag', () => {
      fijarBuild(true, false)
      const spy = vi.spyOn(console, 'debug').mockImplementation(() => {})
      logDebug('ws:mensaje_crudo', { topic: 'test' })
      expect(spy.mock.calls.length).toBeGreaterThan(0)
      const [primerArg] = spy.mock.calls[0]!
      expect(primerArg).toMatch(/\[datamaq\].*:\d+/)
      expect(spy).toHaveBeenCalledWith(expect.any(String), 'ws:mensaje_crudo', {
        version: 'dev',
        topic: 'test',
      })
    })

    it('en build de producción no imprime sin flag', () => {
      fijarBuild(false, false)
      const spy = vi.spyOn(console, 'debug').mockImplementation(() => {})
      logDebug('auth:login:ok', { usuario: 'x' })
      expect(spy).not.toHaveBeenCalled()
    })

    it('en build de producción imprime con el flag datamaq_debug=true', () => {
      fijarBuild(false, true)
      const spy = vi.spyOn(console, 'debug').mockImplementation(() => {})
      logDebug('ws:mensaje_crudo', { topic: 'test' })
      expect(spy).toHaveBeenCalledWith(expect.any(String), 'ws:mensaje_crudo', {
        version: 'dev',
        topic: 'test',
      })
    })
  })

  it('logWarn y logError salen en producción sin flag (señal de fallo real)', () => {
    fijarBuild(false, false)
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})
    logWarn('contrato:items_descartados', { descartados: 1 })
    logError('contrato:respuesta_invalida', {})
    expect(warn).toHaveBeenCalledTimes(1)
    expect(error).toHaveBeenCalledTimes(1)
  })

  it('logWarn llama console.warn con prefijo+archivo, contexto y metadatos', () => {
    const spy = vi.spyOn(console, 'warn').mockImplementation(() => {})
    logWarn('auth:advertencia', { intentos: 2 })
    expect(spy.mock.calls.length).toBeGreaterThan(0)
    const [primerArg] = spy.mock.calls[0]!
    expect(primerArg).toMatch(/\[datamaq\].*:\d+/)
    expect(spy).toHaveBeenCalledWith(expect.any(String), 'auth:advertencia', {
      version: 'dev',
      intentos: 2,
    })
  })

  describe('versión del build en los metadatos', () => {
    afterEach(() => {
      vi.unstubAllGlobals()
    })

    it('logError incluye la versión del build aunque el llamador no la pase', () => {
      vi.stubGlobal('__APP_VERSION__', 'abc1234')
      const spy = vi.spyOn(console, 'error').mockImplementation(() => {})
      logError('http:error', { status: 422 })
      expect(spy).toHaveBeenCalledWith(expect.any(String), 'http:error', {
        version: 'abc1234',
        status: 422,
      })
    })

    it('logWarn incluye la versión del build', () => {
      vi.stubGlobal('__APP_VERSION__', 'abc1234')
      const spy = vi.spyOn(console, 'warn').mockImplementation(() => {})
      logWarn('contrato:items_descartados', { descartados: 1 })
      expect(spy).toHaveBeenCalledWith(expect.any(String), 'contrato:items_descartados', {
        version: 'abc1234',
        descartados: 1,
      })
    })

    it('una clave version explícita del llamador prevalece', () => {
      vi.stubGlobal('__APP_VERSION__', 'abc1234')
      const spy = vi.spyOn(console, 'error').mockImplementation(() => {})
      logError('contexto', { version: 'manual' })
      expect(spy).toHaveBeenCalledWith(expect.any(String), 'contexto', { version: 'manual' })
    })
  })
})
