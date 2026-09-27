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
    expect(spy).toHaveBeenCalledWith(expect.any(String), 'http:error', { status: 404 })
  })

  it('logError sin metadatos usa objeto vacío', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {})
    logError('auth:fallo')
    expect(spy.mock.calls.length).toBeGreaterThan(0)
    const [primerArg] = spy.mock.calls[0]!
    expect(primerArg).toMatch(/\[datamaq\].*:\d+/)
    expect(spy).toHaveBeenCalledWith(expect.any(String), 'auth:fallo', {})
  })

  it('logInfo llama console.info con prefijo+archivo, contexto y metadatos', () => {
    const spy = vi.spyOn(console, 'info').mockImplementation(() => {})
    logInfo('auth:restauracion:anonimo')
    expect(spy.mock.calls.length).toBeGreaterThan(0)
    const [primerArg] = spy.mock.calls[0]!
    expect(primerArg).toMatch(/\[datamaq\].*:\d+/)
    expect(spy).toHaveBeenCalledWith(expect.any(String), 'auth:restauracion:anonimo', {})
  })

  it('logWarn llama console.warn con prefijo+archivo, contexto y metadatos', () => {
    const spy = vi.spyOn(console, 'warn').mockImplementation(() => {})
    logWarn('auth:advertencia', { intentos: 2 })
    expect(spy.mock.calls.length).toBeGreaterThan(0)
    const [primerArg] = spy.mock.calls[0]!
    expect(primerArg).toMatch(/\[datamaq\].*:\d+/)
    expect(spy).toHaveBeenCalledWith(expect.any(String), 'auth:advertencia', { intentos: 2 })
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
    expect(spy).toHaveBeenCalledWith(expect.any(String), 'ws:mensaje_crudo', { topic: 'test' })
    localStorage.removeItem('datamaq_debug')
  })
})
