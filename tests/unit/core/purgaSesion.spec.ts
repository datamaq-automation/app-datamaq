import { createPinia, setActivePinia } from 'pinia'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import {
  purgarSesion,
  purgarStorageNavegador,
  registrarHookPurga,
  resetearStoresMemoria,
} from '@/core/services/purgaSesion'
import {
  contarSocketsActivos,
  desconectarTodosLosWebSockets,
  WebSocketClient,
} from '@/core/services/websocket'
import { useAuthStore } from '@/features/auth/stores/authStore'
import { useAlertasStore } from '@/features/telemetria/stores/alertas'
import { useTelemetriaStore } from '@/features/telemetria/stores/telemetria'
import { TEMA_STORAGE_KEY } from '@/shared/config/constants'

class MockWebSocket {
  static instances: MockWebSocket[] = []
  url: string
  readyState = 0
  onopen: (() => void) | null = null
  onclose: ((ev: { code: number; reason: string; wasClean: boolean }) => void) | null = null
  onerror: ((ev: unknown) => void) | null = null
  onmessage: ((ev: { data: unknown }) => void) | null = null

  constructor(url: string) {
    this.url = url
    MockWebSocket.instances.push(this)
  }

  close(): void {
    this.readyState = 3
  }
}

describe('core/services/purgaSesion — Controles ISO 27001 A.5.15 y A.8.11', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    MockWebSocket.instances = []
    vi.stubGlobal('WebSocket', MockWebSocket)
    localStorage.clear()
    sessionStorage.clear()
  })

  afterEach(() => {
    desconectarTodosLosWebSockets()
    vi.unstubAllGlobals()
  })

  it('desconecta todas las instancias de WebSocketClient activas al invocar desconectarTodosLosWebSockets', () => {
    const ws1 = new WebSocketClient('ws://localhost/test1')
    const ws2 = new WebSocketClient('ws://localhost/test2')

    ws1.conectar(vi.fn())
    ws2.conectar(vi.fn())

    expect(contarSocketsActivos()).toBe(2)

    desconectarTodosLosWebSockets()

    expect(contarSocketsActivos()).toBe(0)
    expect(MockWebSocket.instances.every((s) => s.readyState === 3)).toBe(true)
  })

  it('purga sessionStorage y localStorage preservando únicamente la clave de tema visual', () => {
    localStorage.setItem(TEMA_STORAGE_KEY, 'oscuro')
    localStorage.setItem('datamaq_token_temp', 'secreto-123')
    localStorage.setItem('telemetria_cache', 'datos-sensibles')
    sessionStorage.setItem('usuario_activo', 'operador@planta.com')

    purgarStorageNavegador()

    expect(sessionStorage.getItem('usuario_activo')).toBeNull()
    expect(localStorage.getItem('datamaq_token_temp')).toBeNull()
    expect(localStorage.getItem('telemetria_cache')).toBeNull()
    expect(localStorage.getItem(TEMA_STORAGE_KEY)).toBe('oscuro')
  })

  it('resetea stores reactivos de telemetría y alertas en memoria', () => {
    const telemetria = useTelemetriaStore()
    const alertas = useAlertasStore()

    telemetria.$patch({
      cargandoUltima: true,
      errorUltima: 'error temporal',
    })
    alertas.$patch({
      error: 'error de alertas',
    })

    expect(telemetria.cargandoUltima).toBe(true)
    expect(alertas.error).toBe('error de alertas')

    resetearStoresMemoria()

    expect(telemetria.cargandoUltima).toBe(false)
    expect(telemetria.errorUltima).toBeNull()
    expect(alertas.error).toBeNull()
  })

  it('ejecuta hooks personalizados de purga registrados con registrarHookPurga', () => {
    const hookMock = vi.fn()
    const desregistrar = registrarHookPurga(hookMock)

    purgarSesion()

    expect(hookMock).toHaveBeenCalledTimes(1)

    desregistrar()
    purgarSesion()
    expect(hookMock).toHaveBeenCalledTimes(1)
  })

  it('despacha eventos de logout y purga en window', () => {
    const listenerLogout = vi.fn()
    const listenerPurga = vi.fn()

    window.addEventListener('auth:logout', listenerLogout)
    window.addEventListener('auth:purga-sesion', listenerPurga)

    purgarSesion()

    expect(listenerLogout).toHaveBeenCalled()
    expect(listenerPurga).toHaveBeenCalled()

    window.removeEventListener('auth:logout', listenerLogout)
    window.removeEventListener('auth:purga-sesion', listenerPurga)
  })

  it('authStore.cerrarSesion invoca la purga atómica de sesión', () => {
    const auth = useAuthStore()
    const ws = new WebSocketClient('ws://localhost/test')
    ws.conectar(vi.fn())

    expect(contarSocketsActivos()).toBe(1)

    auth.cerrarSesion()

    expect(auth.sesion).toBeNull()
    expect(contarSocketsActivos()).toBe(0)
  })
})
