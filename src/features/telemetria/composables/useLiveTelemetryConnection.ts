import { ParticipanteEnlace } from '@/core/services/websocket/enlace'
import type { Alerta } from '@/core/types/alerta'
import type { LecturaInstantanea } from '@/core/types/telemetria'
import type { EstadoConexion } from '@/core/types/websocket'
import {
  enrutarMensajeTelemetria,
  type DispositivoActivo,
} from '@/features/telemetria/dominio/enrutadorTelemetria'
import { logDebug, logError, logWarn } from '@/shared/utils/logger'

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
  clienteWs: Pick<
    ParticipanteEnlace,
    'conectar' | 'reconectar' | 'desconectar'
  > = new ParticipanteEnlace(),
) {
  // Dedupe del log de "dispositivo inactivo": sin esto, cada mensaje WS de cada dispositivo no
  // seleccionado (varios por segundo, todos menos el activo) generaba una línea, ahogando la consola.
  const dispositivosIgnoradosReportados = new Set<string>()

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
            // Removido log de ruido: se repite cada 2s sin valor diagnóstico
            handlers.alRecibirInstantanea(enrutado.lectura)
          } else if (enrutado.tipo === 'alerta') {
            handlers.alRecibirAlerta(enrutado.alerta)
            logDebug('telemetria:ws_alerta_aplicada', {
              alertaId: enrutado.alerta.id,
              tipo: enrutado.alerta.tipo_alerta,
            })
          } else if (enrutado.tipo === 'ignorado') {
            if (enrutado.razon === 'parseo_invalido') {
              logWarn('telemetria:ws_inst_parseo_invalido', enrutado.detalle)
            } else if (enrutado.razon === 'dispositivo_inactivo') {
              const deviceId = String(enrutado.detalle?.deviceIdMensaje ?? '')
              if (!dispositivosIgnoradosReportados.has(deviceId)) {
                dispositivosIgnoradosReportados.add(deviceId)
                logDebug('telemetria:ws_dispositivo_inactivo', enrutado.detalle)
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
