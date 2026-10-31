import type { IncomingMessage, ServerResponse } from 'node:http'
import { describe, expect, it, vi } from 'vitest'

import { armarEstadoDev, obtenerEstadoGitActual, pluginEstadoDev } from '../../vite.estado-dev'

describe('vite.estado-dev — utilidades de estado git y plugin de desarrollo', () => {
  describe('armarEstadoDev', () => {
    it('arma estado limpio cuando git devuelve rama, commit y status vacío', () => {
      const estado = armarEstadoDev('develop\n', '4d1f2d9\n', '')
      expect(estado).toEqual({
        rama: 'develop',
        commit: '4d1f2d9',
        sucio: false,
      })
    })

    it('detecta estado sucio cuando hay cambios en el árbol de trabajo', () => {
      const salidaStatus = ' M vite.config.ts\n?? nuevo.txt\n'
      const estado = armarEstadoDev('feat/issue-76\n', '1a2b3c4\n', salidaStatus)
      expect(estado).toEqual({
        rama: 'feat/issue-76',
        commit: '1a2b3c4',
        sucio: true,
      })
    })

    it('mapea HEAD a "(sin rama)" en detached HEAD', () => {
      const estado = armarEstadoDev('HEAD\n', '4d1f2d9\n', '')
      expect(estado.rama).toBe('(sin rama)')
    })

    it('mapea rama vacía o con espacios a "(sin rama)"', () => {
      const estado = armarEstadoDev('   \n', '4d1f2d9\n', '')
      expect(estado.rama).toBe('(sin rama)')
    })

    it('asigna commit "desconocido" si la salida del commit está vacía', () => {
      const estado = armarEstadoDev('main', '   ', '')
      expect(estado.commit).toBe('desconocido')
    })
  })

  describe('obtenerEstadoGitActual', () => {
    it('ejecuta los comandos de git usando el ejecutor inyectado', () => {
      const mockEjecutor = vi.fn((cmd: string) => {
        if (cmd === 'git rev-parse --abbrev-ref HEAD') return 'develop\n'
        if (cmd === 'git rev-parse --short HEAD') return 'abc1234\n'
        if (cmd === 'git status --porcelain') return ''
        return ''
      })

      const estado = obtenerEstadoGitActual(mockEjecutor)

      expect(mockEjecutor).toHaveBeenCalledWith('git rev-parse --abbrev-ref HEAD')
      expect(mockEjecutor).toHaveBeenCalledWith('git rev-parse --short HEAD')
      expect(mockEjecutor).toHaveBeenCalledWith('git status --porcelain')
      expect(estado).toEqual({
        rama: 'develop',
        commit: 'abc1234',
        sucio: false,
      })
    })

    it('es resiliente ante fallos o errores arrojados por el ejecutor', () => {
      const mockEjecutor = vi.fn(() => {
        throw new Error('git no disponible')
      })

      const estado = obtenerEstadoGitActual(mockEjecutor)

      expect(estado).toEqual({
        rama: '(sin rama)',
        commit: 'desconocido',
        sucio: false,
      })
    })
  })

  describe('pluginEstadoDev', () => {
    it('posee nombre vite-plugin-estado-dev y apply: serve', () => {
      const plugin = pluginEstadoDev()
      expect(plugin.name).toBe('vite-plugin-estado-dev')
      expect(plugin.apply).toBe('serve')
    })

    it('expone GET /__estado-dev con Cache-Control no-store y JSON de estado', () => {
      const plugin = pluginEstadoDev()
      expect(plugin.configureServer).toBeDefined()

      type ConnectMiddleware = (req: IncomingMessage, res: ServerResponse, next: () => void) => void

      let middlewareRegistrado: ConnectMiddleware | null = null

      const serverMock = {
        middlewares: {
          use: vi.fn((fn: ConnectMiddleware) => {
            middlewareRegistrado = fn
          }),
        },
      }

      // @ts-expect-error Mock parcial del servidor de Vite
      plugin.configureServer(serverMock)
      expect(middlewareRegistrado).not.toBeNull()

      const req: Partial<IncomingMessage> = {
        method: 'GET',
        url: '/__estado-dev?cacheBuster=123',
      }

      const headers: Record<string, string> = {}
      let cuerpo = ''

      const res = {
        headers,
        cuerpo,
        statusCode: 0,
        setHeader: vi.fn((k: string, v: string) => {
          headers[k] = v
        }),
        end: vi.fn((data: string) => {
          cuerpo = data
        }),
      }

      const next = vi.fn()

      middlewareRegistrado!(
        req as unknown as IncomingMessage,
        res as unknown as ServerResponse,
        next,
      )

      expect(next).not.toHaveBeenCalled()
      expect(res.statusCode).toBe(200)
      expect(headers['Content-Type']).toBe('application/json')
      expect(headers['Cache-Control']).toBe('no-store')

      const datos = JSON.parse(cuerpo)
      expect(datos).toHaveProperty('rama')
      expect(datos).toHaveProperty('commit')
      expect(datos).toHaveProperty('sucio')
    })

    it('pasa la petición con next() si el path no es /__estado-dev o el método no es GET', () => {
      const plugin = pluginEstadoDev()
      type ConnectMiddleware = (req: IncomingMessage, res: ServerResponse, next: () => void) => void

      let middlewareRegistrado: ConnectMiddleware | null = null

      const serverMock = {
        middlewares: {
          use: vi.fn((fn: ConnectMiddleware) => {
            middlewareRegistrado = fn
          }),
        },
      }

      // @ts-expect-error Mock parcial del servidor de Vite
      plugin.configureServer(serverMock)

      const next1 = vi.fn()
      middlewareRegistrado!(
        { method: 'POST', url: '/__estado-dev' } as IncomingMessage,
        {} as ServerResponse,
        next1,
      )
      expect(next1).toHaveBeenCalled()

      const next2 = vi.fn()
      middlewareRegistrado!(
        { method: 'GET', url: '/api/v1/telemetria' } as IncomingMessage,
        {} as ServerResponse,
        next2,
      )
      expect(next2).toHaveBeenCalled()
    })

    it('no está activo durante vite build (apply es estrictamente serve)', () => {
      const plugin = pluginEstadoDev()
      expect(plugin.apply).toBe('serve')
      // Según contrato de Vite, los plugins con apply: 'serve' son descartados por completo en build
      expect(plugin.apply).not.toBe('build')
    })
  })
})
