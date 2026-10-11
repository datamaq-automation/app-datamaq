import { afterEach, describe, expect, it, vi } from 'vitest'

import { logDebug, logError, logInfo, logWarn } from '@/shared/utils/logger'

describe('shared/utils/logger', () => {
  afterEach(() => {
    vi.restoreAllMocks()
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

  it('logInfo no llama console.info si el flag datamaq_debug no está activo', () => {
    const spy = vi.spyOn(console, 'info').mockImplementation(() => {})
    localStorage.removeItem('datamaq_debug')
    logInfo('auth:login:ok', { usuario: 'x' })
    expect(spy).not.toHaveBeenCalled()
  })

  it('logInfo llama console.info con prefijo+archivo, contexto y metadatos si datamaq_debug=true', () => {
    const spy = vi.spyOn(console, 'info').mockImplementation(() => {})
    localStorage.setItem('datamaq_debug', 'true')
    logInfo('auth:restauracion:anonimo')
    expect(spy.mock.calls.length).toBeGreaterThan(0)
    const [primerArg] = spy.mock.calls[0]!
    expect(primerArg).toMatch(/\[datamaq\].*:\d+/)
    expect(spy).toHaveBeenCalledWith(expect.any(String), 'auth:restauracion:anonimo', {
      version: 'dev',
    })
    localStorage.removeItem('datamaq_debug')
  })

  it('logWarn y logError salen aunque el flag esté apagado (señal de fallo real)', () => {
    localStorage.removeItem('datamaq_debug')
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

  it('logDebug no llama console.debug si el flag datamaq_debug no está activo', () => {
    const spy = vi.spyOn(console, 'debug').mockImplementation(() => {})
    localStorage.removeItem('datamaq_debug')
    logDebug('ws:mensaje_crudo', { topic: 'test' })
    expect(spy).not.toHaveBeenCalled()
  })

  it('logDebug llama console.debug con prefijo+archivo, contexto y metadatos si datamaq_debug=true', () => {
    const spy = vi.spyOn(console, 'debug').mockImplementation(() => {})
    localStorage.setItem('datamaq_debug', 'true')
    logDebug('ws:mensaje_crudo', { topic: 'test' })
    expect(spy.mock.calls.length).toBeGreaterThan(0)
    const [primerArg] = spy.mock.calls[0]!
    expect(primerArg).toMatch(/\[datamaq\].*:\d+/)
    expect(spy).toHaveBeenCalledWith(expect.any(String), 'ws:mensaje_crudo', {
      version: 'dev',
      topic: 'test',
    })
    localStorage.removeItem('datamaq_debug')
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

    it('logInfo incluye la versión cuando el flag de debug está activo', () => {
      vi.stubGlobal('__APP_VERSION__', 'abc1234')
      const spy = vi.spyOn(console, 'info').mockImplementation(() => {})
      localStorage.setItem('datamaq_debug', 'true')
      logInfo('auth:login:ok', { usuario: 'x' })
      localStorage.removeItem('datamaq_debug')
      expect(spy).toHaveBeenCalledWith(expect.any(String), 'auth:login:ok', {
        version: 'abc1234',
        usuario: 'x',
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
