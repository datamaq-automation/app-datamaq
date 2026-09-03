import {
  WebSocketClient,
  extraerDeviceIdDeTopic,
  extraerSubtopico,
} from '@/core/services/websocket'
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
export function useLiveTelemetryConnection(
  handlers: HandlersLiveTelemetry,
  clienteWs: WebSocketClient = new WebSocketClient(),
) {
  function conectarEnVivo(): void {
    clienteWs.conectar(
      (mensaje) => {
        try {
          const subtopico = extraerSubtopico(mensaje.topic)
          const delTopic = extraerDeviceIdDeTopic(mensaje.topic)
          const delPayload =
            typeof mensaje.data['device_id'] === 'string'
              ? mensaje.data['device_id']
              : typeof mensaje.data['dispositivo_id'] === 'string'
                ? mensaje.data['dispositivo_id']
                : null
          const deviceIdFallback = delTopic ?? delPayload

          logDebug('telemetria:ws_mensaje_recibido', {
            topic: mensaje.topic,
            subtopico,
            deviceIdFallback,
          })

          const enrutado = enrutarMensajeTelemetria(
            mensaje,
            handlers.obtenerDispositivoSeleccionado(),
          )

          if (enrutado.tipo === 'instantanea') {
            handlers.alRecibirInstantanea(enrutado.lectura)
            logInfo('telemetria:ws_inst_aplicado', {
              deviceId: enrutado.lectura.dispositivo_id,
              potencia_W: enrutado.lectura.potencia_activa_total_W,
            })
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
              logDebug('telemetria:ws_inst_ignorado_dispositivo_inactivo', enrutado.detalle)
            } else if (enrutado.razon === 'alerta_invalida') {
              logWarn('telemetria:ws_alerta_invalida', enrutado.detalle)
            } else if (enrutado.razon === 'subtopico_no_procesado') {
              logDebug('telemetria:ws_subtopico_no_procesado', enrutado.detalle)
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
