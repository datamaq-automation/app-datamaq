import { describe, expect, it, vi } from 'vitest'

import type { WebSocketClient } from '@/core/services/websocket'
import type { Alerta } from '@/core/types/alerta'
import type { LecturaInstantanea } from '@/core/types/telemetria'
import type { EstadoConexion, MensajeWS } from '@/core/types/websocket'
import * as enrutadorTelemetria from '@/features/telemetria/dominio/enrutadorTelemetria'
import { useLiveTelemetryConnection } from '@/features/telemetria/composables/useLiveTelemetryConnection'
import { logDebug, logError, logWarn } from '@/shared/utils/logger'

vi.mock('@/shared/utils/logger', () => ({
  logDebug: vi.fn(),
  logError: vi.fn(),
  logWarn: vi.fn(),
}))

function crearClienteWsFake() {
  let onMensaje: ((mensaje: MensajeWS) => void) | undefined
  let onEstado: ((estado: EstadoConexion) => void) | undefined
  return {
    conectar: vi.fn((m: typeof onMensaje, e: typeof onEstado) => {
      onMensaje = m
      onEstado = e
    }),
    reconectar: vi.fn(),
    desconectar: vi.fn(),
    emitirMensaje: (mensaje: MensajeWS) => onMensaje?.(mensaje),
    emitirEstado: (estado: EstadoConexion) => onEstado?.(estado),
  } as unknown as WebSocketClient & {
    emitirMensaje: (mensaje: MensajeWS) => void
    emitirEstado: (estado: EstadoConexion) => void
  }
}

const mensajeBase: MensajeWS = {
  topic: 'dev-1/inst',
  data: {},
  received_at: '2024-01-01T00:00:00Z',
}

describe('features/telemetria/composables/useLiveTelemetryConnection', () => {
  it('despacha instantanea, alerta y estado de conexión a los handlers', () => {
    const clienteWs = crearClienteWsFake()
    const handlers = {
      obtenerDispositivoSeleccionado: vi.fn(() => null),
      alRecibirInstantanea: vi.fn(),
      alRecibirAlerta: vi.fn(),
      alCambiarEstadoConexion: vi.fn(),
    }
    const { conectarEnVivo, reconectar, desconectar } = useLiveTelemetryConnection(
      handlers,
      clienteWs,
    )

    conectarEnVivo()
    expect(clienteWs.conectar).toHaveBeenCalledTimes(1)

    const lectura = { dispositivo_id: 'dev-1' } as unknown as LecturaInstantanea
    vi.spyOn(enrutadorTelemetria, 'enrutarMensajeTelemetria').mockReturnValueOnce({
      tipo: 'instantanea',
      lectura,
    })
    clienteWs.emitirMensaje(mensajeBase)
    expect(handlers.alRecibirInstantanea).toHaveBeenCalledWith(lectura)

    const alerta = { id: 'a1', tipo_alerta: 'x' } as unknown as Alerta
    vi.spyOn(enrutadorTelemetria, 'enrutarMensajeTelemetria').mockReturnValueOnce({
      tipo: 'alerta',
      alerta,
    })
    clienteWs.emitirMensaje(mensajeBase)
    expect(handlers.alRecibirAlerta).toHaveBeenCalledWith(alerta)
    expect(logDebug).toHaveBeenCalledWith('telemetria:ws_alerta_aplicada', {
      alertaId: 'a1',
      tipo: 'x',
    })

    clienteWs.emitirEstado('conectado')
    expect(handlers.alCambiarEstadoConexion).toHaveBeenCalledWith('conectado')

    reconectar()
    expect(clienteWs.reconectar).toHaveBeenCalledTimes(1)

    desconectar()
    expect(clienteWs.desconectar).toHaveBeenCalledTimes(1)
  })

  it('registra cada razón de mensaje ignorado con el nivel de log correspondiente', () => {
    const clienteWs = crearClienteWsFake()
    const handlers = {
      obtenerDispositivoSeleccionado: vi.fn(() => null),
      alRecibirInstantanea: vi.fn(),
      alRecibirAlerta: vi.fn(),
      alCambiarEstadoConexion: vi.fn(),
    }
    const { conectarEnVivo } = useLiveTelemetryConnection(handlers, clienteWs)
    conectarEnVivo()

    const casos: Array<{
      razon: 'parseo_invalido' | 'dispositivo_inactivo' | 'alerta_invalida' | 'excepcion'
      spy: ReturnType<typeof vi.fn>
    }> = [
      { razon: 'parseo_invalido', spy: logWarn as unknown as ReturnType<typeof vi.fn> },
      { razon: 'dispositivo_inactivo', spy: logDebug as unknown as ReturnType<typeof vi.fn> },
      { razon: 'alerta_invalida', spy: logWarn as unknown as ReturnType<typeof vi.fn> },
      { razon: 'excepcion', spy: logError as unknown as ReturnType<typeof vi.fn> },
    ]

    for (const { razon, spy } of casos) {
      spy.mockClear()
      vi.spyOn(enrutadorTelemetria, 'enrutarMensajeTelemetria').mockReturnValueOnce({
        tipo: 'ignorado',
        razon,
        detalle: { motivo: razon },
      })
      clienteWs.emitirMensaje(mensajeBase)
      expect(spy).toHaveBeenCalled()
    }
  })

  it('loguea "dispositivo_inactivo" una sola vez por deviceId, no en cada mensaje', () => {
    const clienteWs = crearClienteWsFake()
    const handlers = {
      obtenerDispositivoSeleccionado: vi.fn(() => null),
      alRecibirInstantanea: vi.fn(),
      alRecibirAlerta: vi.fn(),
      alCambiarEstadoConexion: vi.fn(),
    }
    const { conectarEnVivo } = useLiveTelemetryConnection(handlers, clienteWs)
    conectarEnVivo()
    ;(logDebug as unknown as ReturnType<typeof vi.fn>).mockClear()

    vi.spyOn(enrutadorTelemetria, 'enrutarMensajeTelemetria').mockReturnValue({
      tipo: 'ignorado',
      razon: 'dispositivo_inactivo',
      detalle: { deviceIdMensaje: 'dev-x' },
    })

    clienteWs.emitirMensaje(mensajeBase)
    clienteWs.emitirMensaje(mensajeBase)
    clienteWs.emitirMensaje(mensajeBase)

    expect(logDebug).toHaveBeenCalledTimes(1)
  })

  it('captura excepciones lanzadas durante el enrutamiento y las loguea', () => {
    const clienteWs = crearClienteWsFake()
    const handlers = {
      obtenerDispositivoSeleccionado: vi.fn(() => null),
      alRecibirInstantanea: vi.fn(),
      alRecibirAlerta: vi.fn(),
      alCambiarEstadoConexion: vi.fn(),
    }
    const { conectarEnVivo } = useLiveTelemetryConnection(handlers, clienteWs)
    conectarEnVivo()

    vi.spyOn(enrutadorTelemetria, 'enrutarMensajeTelemetria').mockImplementationOnce(() => {
      throw new Error('boom')
    })

    expect(() => clienteWs.emitirMensaje(mensajeBase)).not.toThrow()
    expect(logError).toHaveBeenCalledWith(
      'telemetria:ws_despacho_excepcion',
      expect.objectContaining({ topic: mensajeBase.topic }),
    )
  })
})
