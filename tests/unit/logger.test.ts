import { afterEach, describe, expect, it, vi } from 'vitest'

import { logDebug, logError, logInfo, logWarn } from '@/shared/utils/logger'

describe('shared/utils/logger', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('logError llama console.error con prefijo, contexto y metadatos', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {})
    logError('http:error', { status: 404 })
    expect(spy).toHaveBeenCalledWith('[datamaq]', 'http:error', { status: 404 })
  })

  it('logError sin metadatos usa objeto vacío', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {})
    logError('auth:fallo')
    expect(spy).toHaveBeenCalledWith('[datamaq]', 'auth:fallo', {})
  })

  it('logInfo llama console.info con prefijo, contexto y metadatos', () => {
    const spy = vi.spyOn(console, 'info').mockImplementation(() => {})
    logInfo('auth:restauracion:anonimo')
    expect(spy).toHaveBeenCalledWith('[datamaq]', 'auth:restauracion:anonimo', {})
  })

  it('logWarn llama console.warn con prefijo, contexto y metadatos', () => {
    const spy = vi.spyOn(console, 'warn').mockImplementation(() => {})
    logWarn('auth:advertencia', { intentos: 2 })
    expect(spy).toHaveBeenCalledWith('[datamaq]', 'auth:advertencia', { intentos: 2 })
  })

  it('logDebug llama console.debug con prefijo, contexto y metadatos', () => {
    const spy = vi.spyOn(console, 'debug').mockImplementation(() => {})
    logDebug('ws:mensaje_crudo', { topic: 'test' })
    expect(spy).toHaveBeenCalledWith('[datamaq]', 'ws:mensaje_crudo', { topic: 'test' })
  })
})
