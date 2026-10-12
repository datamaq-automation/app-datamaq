import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import {
  CLAVE_REINTENTO_CHUNK,
  esErrorModuloDinamico,
  manejarErrorModuloDinamico,
} from '@/app/router/errorModulos'

describe('app/router/errorModulos', () => {
  beforeEach(() => {
    sessionStorage.clear()
    vi.restoreAllMocks()
  })

  afterEach(() => {
    sessionStorage.clear()
  })

  describe('CA-1: esErrorModuloDinamico', () => {
    it('detecta error de Firefox (error loading dynamically imported module)', () => {
      const err = new Error(
        'error loading dynamically imported module: https://app.datamaq.com.ar/assets/ResolverRutaLegadaPage-D9OHtIF5.js',
      )
      expect(esErrorModuloDinamico(err)).toBe(true)
    })

    it('detecta error de Chromium (Failed to fetch dynamically imported module)', () => {
      const err = new TypeError(
        'Failed to fetch dynamically imported module: https://app.datamaq.com.ar/assets/DashboardView-abc.js',
      )
      expect(esErrorModuloDinamico(err)).toBe(true)
    })

    it('detecta error de WebKit / Safari (Importing a module script failed)', () => {
      const err = new TypeError('Importing a module script failed.')
      expect(esErrorModuloDinamico(err)).toBe(true)
    })

    it('detecta error transmitido como string', () => {
      expect(
        esErrorModuloDinamico(
          'error loading dynamically imported module: https://example.com/chunk.js',
        ),
      ).toBe(true)
    })

    it('retorna false para errores genéricos o no relacionados', () => {
      expect(esErrorModuloDinamico(new Error('Network request failed'))).toBe(false)
      expect(esErrorModuloDinamico(new ReferenceError('foo is not defined'))).toBe(false)
      expect(esErrorModuloDinamico(null)).toBe(false)
      expect(esErrorModuloDinamico(undefined)).toBe(false)
      expect(esErrorModuloDinamico({})).toBe(false)
    })
  })

  describe('CA-2: manejarErrorModuloDinamico', () => {
    it('ignora errores que no son de carga de módulos dinámicos', () => {
      const reloadSpy = vi.fn()
      vi.stubGlobal('location', { ...window.location, reload: reloadSpy })

      manejarErrorModuloDinamico(new Error('Otro error'), '/dashboard')

      expect(sessionStorage.getItem(CLAVE_REINTENTO_CHUNK)).toBeNull()
      expect(reloadSpy).not.toHaveBeenCalled()
    })

    it('ejecuta reload si la ruta actual coincide con el destino en el primer fallo', () => {
      const reloadSpy = vi.fn()
      vi.stubGlobal('location', {
        pathname: '/',
        search: '',
        reload: reloadSpy,
        assign: vi.fn(),
      })

      const err = new Error('error loading dynamically imported module: /assets/test.js')
      manejarErrorModuloDinamico(err, '/')

      expect(sessionStorage.getItem(CLAVE_REINTENTO_CHUNK)).toBe('true')
      expect(reloadSpy).toHaveBeenCalledTimes(1)
    })

    it('ejecuta assign si la ruta de destino es distinta de la actual', () => {
      const assignSpy = vi.fn()
      vi.stubGlobal('location', {
        pathname: '/login',
        search: '',
        reload: vi.fn(),
        assign: assignSpy,
      })

      const err = new Error('Failed to fetch dynamically imported module: /assets/test.js')
      manejarErrorModuloDinamico(err, '/plantas/1/dashboard')

      expect(sessionStorage.getItem(CLAVE_REINTENTO_CHUNK)).toBe('true')
      expect(assignSpy).toHaveBeenCalledWith('/plantas/1/dashboard')
    })

    it('evita bucle infinito si la bandera ya estaba seteada en sessionStorage', () => {
      sessionStorage.setItem(CLAVE_REINTENTO_CHUNK, 'true')
      const reloadSpy = vi.fn()
      const assignSpy = vi.fn()
      const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {})

      vi.stubGlobal('location', {
        pathname: '/',
        search: '',
        reload: reloadSpy,
        assign: assignSpy,
      })

      const err = new Error('error loading dynamically imported module: /assets/test.js')
      manejarErrorModuloDinamico(err, '/')

      expect(reloadSpy).not.toHaveBeenCalled()
      expect(assignSpy).not.toHaveBeenCalled()
      expect(sessionStorage.getItem(CLAVE_REINTENTO_CHUNK)).toBeNull()
      expect(consoleSpy).toHaveBeenCalledWith(
        'Error persistente cargando módulo dinámico tras recarga:',
        err,
      )
    })
  })
})
