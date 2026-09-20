import { WebSocketClient } from '@/core/services/websocket'
import type { Alerta } from '@/core/types/alerta'
import type { LecturaInstantanea } from '@/core/types/telemetria'
import type { EstadoConexion } from '@/core/types/websocket'
import {
  enrutarMensajeTelemetria,
  type DispositivoActivo,
} from '@/features/telemetria/dominio/enrutadorTelemetria'
import { logDebug, logError, logInfo, logWarn } from '@/shared/utils/logger'

export interface HandlersLiveTelemetry {
  obtenerDispositivoSeleccionado: () => DispositivoActivo | null
  alRecibirInstantanea: (lectura: LecturaInstantanea) => void
  alRecibirAlerta: (alerta: Alerta) => void
  alCambiarEstadoConexion: (estado: EstadoConexion) => void
}

/**
 * Composable que gestiona la conexión en vivo vía WebSocket, suscripción y despacho de eventos.
 */
/** Dispositivos ya reportados como ignorados: el MQTT del otro medidor llega cada pocos segundos. */
const dispositivosIgnoradosReportados = new Set<string>()

export function useLiveTelemetryConnection(
  handlers: HandlersLiveTelemetry,
  clienteWs: WebSocketClient = new WebSocketClient(),
) {
  function conectarEnVivo(): void {
    logDebug('liveConnection:conectando', {
      dispositivoSeleccionado: handlers.obtenerDispositivoSeleccionado()?.id ?? 'ninguno',
      timestamp: new Date().toISOString(),
    })

    clienteWs.conectar(
      (mensaje) => {
        try {
          const enrutado = enrutarMensajeTelemetria(
            mensaje,
            handlers.obtenerDispositivoSeleccionado(),
          )

          if (enrutado.tipo === 'instantanea') {
            logDebug('liveConnection:msg_instantanea', {
              dispositivo: enrutado.lectura.dispositivo_id,
              timestamp: enrutado.lectura.registrado_en,
            })
            handlers.alRecibirInstantanea(enrutado.lectura)
          } else if (enrutado.tipo === 'alerta') {
            handlers.alRecibirAlerta(enrutado.alerta)
            logInfo('telemetria:ws_alerta_aplicada', {
              alertaId: enrutado.alerta.id,
              tipo: enrutado.alerta.tipo_alerta,
            })
          } else if (enrutado.tipo === 'ignorado') {
            if (enrutado.razon === 'parseo_invalido') {
              logWarn('telemetria:ws_inst_parseo_invalido', enrutado.detalle)
            } else if (enrutado.razon === 'dispositivo_inactivo') {
              const clave = String(enrutado.detalle?.deviceIdMensaje ?? '')
              if (!dispositivosIgnoradosReportados.has(clave)) {
                dispositivosIgnoradosReportados.add(clave)
                logDebug('telemetria:ws_inst_ignorado_dispositivo_inactivo', enrutado.detalle)
              }
            } else if (enrutado.razon === 'alerta_invalida') {
              logWarn('telemetria:ws_alerta_invalida', enrutado.detalle)
            } else if (enrutado.razon === 'excepcion') {
              logError('telemetria:ws_despacho_excepcion', enrutado.detalle)
            }
          }
        } catch (err) {
          logError('telemetria:ws_despacho_excepcion', { error: err, topic: mensaje.topic })
        }
      },
      (estado) => handlers.alCambiarEstadoConexion(estado),
    )
  }

  function reconectar(): void {
    clienteWs.reconectar()
  }

  function desconectar(): void {
    clienteWs.desconectar()
  }

  return {
    clienteWs,
    conectarEnVivo,
    reconectar,
    desconectar,
  }
}
