import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import {
  WebSocketClient,
  extraerDeviceIdDeTopic,
  extraerSubtopico,
  normalizarLecturaInstantanea,
  parsearMensajeInst,
  resolverUrlWebSocket,
} from '@/core/services/websocket'
import { WS_ENLACE_ESTABLE_MS } from '@/shared/config/constants'
import { fechaIso, mensajeWS } from '../fixtures'

class FakeWebSocket {
  static instances: FakeWebSocket[] = []
  url: string
  onopen: (() => void) | null = null
  onmessage: ((evento: MessageEvent) => void) | null = null
  onerror: ((evento: Event) => void) | null = null
  onclose: ((evento: CloseEvent) => void) | null = null
  cerrada = false

  constructor(url: string) {
    this.url = url
    FakeWebSocket.instances.push(this)
  }

  close(): void {
    this.cerrada = true
  }

  emitirOpen(): void {
    this.onopen?.()
  }

  emitirError(error: unknown = new Event('error')): void {
    this.onerror?.(error as Event)
  }

  emitirMensaje(datos: unknown): void {
    this.onmessage?.({ data: datos } as MessageEvent)
  }

  emitirClose(code: number = 1006): void {
    this.onclose?.({ code } as CloseEvent)
  }
}

describe('core/services/websocket — normalizadores', () => {
  it('extrae device_id (MAC) del topic', () => {
    expect(extraerDeviceIdDeTopic('datamaq/planta/aa:bb:cc:dd:ee:ff/inst')).toBe(
      'aa:bb:cc:dd:ee:ff',
    )
    expect(extraerDeviceIdDeTopic('a/b')).toBeNull()
  })

  it('extrae subtópico del topic', () => {
    expect(extraerSubtopico('datamaq/planta/aa:bb:cc:dd:ee:ff/energyio')).toBe('energyio')
    expect(extraerSubtopico('a/b/c')).toBeNull()
    expect(extraerSubtopico('telemetria/alertas/AABBCCDD0001')).toBe('alertas')
    expect(extraerDeviceIdDeTopic('telemetria/alertas/AABBCCDD0001')).toBe('AABBCCDD0001')
  })

  it('normaliza lectura instantánea desde arreglo de fases', () => {
    const lectura = normalizarLecturaInstantanea(mensajeWS.data, 'aa:bb:cc:dd:ee:ff', fechaIso)
    expect(lectura).not.toBeNull()
    expect(lectura?.dispositivo_id).toBe('aa:bb:cc:dd:ee:ff')
    expect(lectura?.fase_r.voltage_V).toBe(223.4)
    expect(lectura?.potencia_activa_total_W).toBe(755.0)
    expect(lectura?.factor_potencia_total).toBe(0.99)
  })

  it('suma fases cuando total no trae potencias', () => {
    const data = {
      f: [
        { n: 'R', p: 100 },
        { n: 'S', p: 100 },
        { n: 'T', p: 100 },
      ],
    }
    const lectura = normalizarLecturaInstantanea(data, 'mac', fechaIso)
    expect(lectura?.potencia_activa_total_W).toBe(300)
  })

  it('devuelve null sin fases', () => {
    expect(normalizarLecturaInstantanea({}, 'mac', fechaIso)).toBeNull()
  })

  it('normaliza fases desde phase_r/s/t', () => {
    const data = {
      phase_r: { voltage_V: 223.4, net_active_power_W: 250 },
      phase_s: { voltage_V: 222.1, net_active_power_W: 245 },
      phase_t: { voltage_V: 223.9, net_active_power_W: 260 },
    }
    const lectura = normalizarLecturaInstantanea(data, 'mac', fechaIso)
    expect(lectura?.fase_r.voltage_V).toBe(223.4)
    expect(lectura?.potencia_activa_total_W).toBe(755)
  })

  it('convierte strings numéricos en fases', () => {
    const data = { phase_r: { voltage_V: '223.4', net_active_power_W: '250' } }
    const lectura = normalizarLecturaInstantanea(data, 'mac', fechaIso)
    expect(lectura?.fase_r.voltage_V).toBe(223.4)
    expect(lectura?.potencia_activa_total_W).toBe(250)
  })

  it('normaliza lectura con tot en lugar de total', () => {
    const data = {
      f: [{ n: 'R', p: 100 }],
      tot: { net_active_power_W: 100, power_factor: 1 },
    }
    const lectura = normalizarLecturaInstantanea(data, 'mac', fechaIso)
    expect(lectura?.potencia_activa_total_W).toBe(100)
  })
})

describe('core/services/websocket — WebSocketClient', () => {
  beforeEach(() => {
    FakeWebSocket.instances = []
    vi.stubGlobal('WebSocket', FakeWebSocket)
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    vi.useRealTimers()
  })

  it('emite estados conectando/conectado y mensajes parseados', () => {
    const cliente = new WebSocketClient('ws://test/live')
    const onMensaje = vi.fn()
    const onEstado = vi.fn()
    cliente.conectar(onMensaje, onEstado)

    expect(onEstado).toHaveBeenCalledWith('conectando')

    const socket = FakeWebSocket.instances[0]
    expect(socket).toBeDefined()
    socket?.emitirOpen()
    expect(onEstado).toHaveBeenCalledWith('conectado')

    socket?.emitirMensaje(JSON.stringify(mensajeWS))
    expect(onMensaje).toHaveBeenCalledTimes(1)
    expect(onMensaje).toHaveBeenCalledWith(expect.objectContaining({ topic: mensajeWS.topic }))
  })

  it('ignora payload JSON inválido', () => {
    const cliente = new WebSocketClient('ws://test/live')
    const onMensaje = vi.fn()
    cliente.conectar(onMensaje)
    FakeWebSocket.instances[0]?.emitirMensaje('no-es-json')
    expect(onMensaje).not.toHaveBeenCalled()
  })

  it('ignora payload que no cumple schema', () => {
    const cliente = new WebSocketClient('ws://test/live')
    const onMensaje = vi.fn()
    cliente.conectar(onMensaje)
    FakeWebSocket.instances[0]?.emitirMensaje(JSON.stringify({ topic: 'sin-data' }))
    expect(onMensaje).not.toHaveBeenCalled()
  })

  it('programa reconexión al cerrarse sin desconexión manual', () => {
    const cliente = new WebSocketClient('ws://test/live')
    cliente.conectar(vi.fn())
    const socket = FakeWebSocket.instances[0]
    socket?.emitirClose()
    vi.advanceTimersByTime(1_000)
    expect(FakeWebSocket.instances.length).toBe(2)
  })

  it('no reconecta tras desconexión manual', () => {
    const cliente = new WebSocketClient('ws://test/live')
    cliente.conectar(vi.fn())
    const socket = FakeWebSocket.instances[0]
    cliente.desconectar()
    expect(socket?.cerrada).toBe(true)
    socket?.emitirClose()
    vi.advanceTimersByTime(1_000)
    expect(FakeWebSocket.instances.length).toBe(1)
  })

  it('acepta payload objeto directo (sin JSON string)', () => {
    const cliente = new WebSocketClient('ws://test/live')
    const onMensaje = vi.fn()
    cliente.conectar(onMensaje)
    FakeWebSocket.instances[0]?.emitirMensaje(mensajeWS)
    expect(onMensaje).toHaveBeenCalledTimes(1)
  })

  it('limpia temporizador de reconexión pendiente al desconectar', () => {
    const cliente = new WebSocketClient('ws://test/live')
    cliente.conectar(vi.fn())
    FakeWebSocket.instances[0]?.emitirClose()
    cliente.desconectar()
    vi.advanceTimersByTime(5_000)
    expect(FakeWebSocket.instances.length).toBe(1)
  })

  it('fuerza reconexión inmediata al invocar reconectar()', () => {
    const cliente = new WebSocketClient('ws://test/live')
    const onEstado = vi.fn()
    cliente.conectar(vi.fn(), onEstado)

    expect(FakeWebSocket.instances.length).toBe(1)
    FakeWebSocket.instances[0]?.emitirClose()

    cliente.reconectar()
    expect(FakeWebSocket.instances.length).toBe(2)
    expect(onEstado).toHaveBeenCalledWith('conectando')
  })

  it('espacia los reintentos si el servidor acepta y corta enseguida (1008)', () => {
    const cliente = new WebSocketClient('ws://test/live')
    cliente.conectar(vi.fn())
    const abrirYCortar = () => {
      const socket = FakeWebSocket.instances.at(-1)
      socket?.emitirOpen()
      socket?.emitirClose(1008)
    }

    abrirYCortar()
    vi.advanceTimersByTime(1_000)
    expect(FakeWebSocket.instances.length).toBe(2)

    abrirYCortar()
    vi.advanceTimersByTime(1_000)
    expect(FakeWebSocket.instances.length).toBe(2)
    vi.advanceTimersByTime(1_000)
    expect(FakeWebSocket.instances.length).toBe(3)
  })

  it('no alterna el estado mientras los reintentos automáticos siguen fallando', () => {
    const cliente = new WebSocketClient('ws://test/live')
    const onEstado = vi.fn()
    cliente.conectar(vi.fn(), onEstado)
    FakeWebSocket.instances[0]?.emitirOpen()
    FakeWebSocket.instances[0]?.emitirClose(1008)
    onEstado.mockClear()

    vi.advanceTimersByTime(1_000)
    FakeWebSocket.instances[1]?.emitirOpen()
    FakeWebSocket.instances[1]?.emitirClose(1008)

    const estados = onEstado.mock.calls.map(([estado]) => estado)
    expect(estados.every((estado) => estado === 'desconectado')).toBe(true)
  })

  it('tras una caída informa conectado cuando el enlace se sostiene o llega un mensaje', () => {
    const cliente = new WebSocketClient('ws://test/live')
    const onEstado = vi.fn()
    cliente.conectar(vi.fn(), onEstado)
    FakeWebSocket.instances[0]?.emitirClose()
    vi.advanceTimersByTime(1_000)
    onEstado.mockClear()

    FakeWebSocket.instances[1]?.emitirOpen()
    expect(onEstado).not.toHaveBeenCalled()
    vi.advanceTimersByTime(WS_ENLACE_ESTABLE_MS)
    expect(onEstado).toHaveBeenLastCalledWith('conectado')

    FakeWebSocket.instances[1]?.emitirClose()
    vi.advanceTimersByTime(1_000)
    FakeWebSocket.instances[2]?.emitirOpen()
    FakeWebSocket.instances[2]?.emitirMensaje(mensajeWS)
    expect(onEstado).toHaveBeenLastCalledWith('conectado')
  })

  it('despacha auth:unauthorized y no reconecta ante cierre con código 4401', () => {
    const dispatchMock = vi.spyOn(window, 'dispatchEvent').mockImplementation(() => true)
    const cliente = new WebSocketClient('ws://test/live')
    cliente.conectar(vi.fn())

    FakeWebSocket.instances[0]?.emitirClose(4401)
    vi.advanceTimersByTime(5_000)

    expect(FakeWebSocket.instances.length).toBe(1)
    expect(dispatchMock).toHaveBeenCalledWith(
      expect.objectContaining({ type: 'auth:unauthorized' }),
    )
    dispatchMock.mockRestore()
  })

  it('ante un cierre 1013 reconecta sin cerrar la sesión', () => {
    const alCerrarSesion = vi.fn()
    window.addEventListener('auth:unauthorized', alCerrarSesion)
    const cliente = new WebSocketClient('ws://test/live')
    cliente.conectar(vi.fn())

    FakeWebSocket.instances[0]?.emitirOpen()
    FakeWebSocket.instances[0]?.emitirClose(1013)
    vi.advanceTimersByTime(1_000)

    expect(FakeWebSocket.instances.length).toBe(2)
    expect(alCerrarSesion).not.toHaveBeenCalled()
    window.removeEventListener('auth:unauthorized', alCerrarSesion)
  })

  it('registra y maneja onerror sin lanzar excepciones no controladas', () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
    const cliente = new WebSocketClient('ws://test/live')
    cliente.conectar(vi.fn())

    const socket = FakeWebSocket.instances[0]
    expect(socket?.onerror).toBeDefined()
    socket?.emitirError(new Error('Fallo de socket'))

    expect(errorSpy).toHaveBeenCalledWith(
      expect.stringMatching(/^\[datamaq\] /),
      'ws:error',
      expect.objectContaining({ url: 'ws://test/live' }),
    )
    errorSpy.mockRestore()
  })
})

describe('core/services/websocket — resolverUrlWebSocket', () => {
  it('resuelve rutas relativas a URLs ws:// o wss:// usando window.location', () => {
    expect(resolverUrlWebSocket('/ws/live')).toMatch(/^wss?:\/\//)
    expect(resolverUrlWebSocket('/ws/live')).toContain('/ws/live')
  })

  it('mantiene URLs absolutas intactas', () => {
    expect(resolverUrlWebSocket('ws://192.168.1.50:8000/ws/live')).toBe(
      'ws://192.168.1.50:8000/ws/live',
    )
    expect(resolverUrlWebSocket('wss://api.datamaq.com.ar/ws/live')).toBe(
      'wss://api.datamaq.com.ar/ws/live',
    )
  })
})

describe('core/services/websocket — parsearMensajeInst robusto', () => {
  it('inyecta deviceIdFallback cuando data no trae dispositivo_id pero sí el resto de la lectura', () => {
    const dataSinDeviceId = {
      registrado_en: '2026-08-17T12:00:00Z',
      fase_r: {
        voltage_V: 220,
        current_A: 10,
        net_active_power_W: 2200,
        net_reactive_power_VAR: 0,
        net_apparent_power_VA: 2200,
        power_factor: 1,
      },
      fase_s: {
        voltage_V: 220,
        current_A: 10,
        net_active_power_W: 2200,
        net_reactive_power_VAR: 0,
        net_apparent_power_VA: 2200,
        power_factor: 1,
      },
      fase_t: {
        voltage_V: 220,
        current_A: 10,
        net_active_power_W: 2200,
        net_reactive_power_VAR: 0,
        net_apparent_power_VA: 2200,
        power_factor: 1,
      },
      potencia_activa_total_W: 6600,
      potencia_reactiva_total_VAR: 0,
      potencia_aparente_total_VA: 6600,
      factor_potencia_total: 1,
    }

    const resultado = parsearMensajeInst(dataSinDeviceId, 'AABBCCDD0001', '2026-08-17T12:00:00Z')
    expect(resultado.ok).toBe(true)
    if (resultado.ok) {
      expect(resultado.lectura.dispositivo_id).toBe('AABBCCDD0001')
      expect(resultado.lectura.potencia_activa_total_W).toBe(6600)
    }
  })

  it('extrae subtópicos y deviceId de diferentes estructuras de topic MQTT', () => {
    expect(extraerSubtopico('m/wifi/AABBCCDD0001/inst')).toBe('inst')
    expect(extraerSubtopico('devices/AABBCCDD0001/inst')).toBe('inst')
    expect(extraerSubtopico('telemetria/inst')).toBe('inst')

    expect(extraerDeviceIdDeTopic('m/wifi/AABBCCDD0001/inst')).toBe('AABBCCDD0001')
    expect(extraerDeviceIdDeTopic('devices/AABBCCDD0001/inst')).toBe('AABBCCDD0001')
    expect(extraerDeviceIdDeTopic('telemetria/AABBCCDD0001/inst')).toBe('AABBCCDD0001')
  })
})
