import { AlertaSchema } from '@/core/schemas/alerta'
import {
  extraerDeviceIdDeTopic,
  extraerSubtopico,
  parsearMensajeInst,
} from '@/core/services/websocket'
import type { Alerta } from '@/core/types/alerta'
import type { LecturaInstantanea } from '@/core/types/telemetria'
import type { MensajeWS } from '@/core/types/websocket'
import { coincideDispositivo } from '@/features/telemetria/dominio/identidadDispositivo'

export type MensajeEnrutado =
  | { tipo: 'instantanea'; lectura: LecturaInstantanea }
  | { tipo: 'alerta'; alerta: Alerta }
  | { tipo: 'ignorado'; razon: string; detalle?: Record<string, unknown> }

export interface DispositivoActivo {
  id: string
  device_uid?: string | null
}

/**
 * Enruta e interpreta los mensajes provenientes del transporte WebSocket:
 * - Valida y parsea el payload según el subtópico ('inst' o 'alertas').
 * - Asocia con el dispositivo seleccionado activo o descarta si pertenece a otro.
 */
export function enrutarMensajeTelemetria(
  mensaje: MensajeWS,
  seleccionado: DispositivoActivo | null,
): MensajeEnrutado {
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

    if (subtopico === 'inst') {
      const resultado = parsearMensajeInst(mensaje.data, deviceIdFallback, mensaje.received_at)
      if (!resultado.ok) {
        return {
          tipo: 'ignorado',
          razon: 'parseo_invalido',
          detalle: { topic: mensaje.topic, deviceIdFallback },
        }
      }

      const deviceId = resultado.lectura.dispositivo_id
      const esActivo = coincideDispositivo(seleccionado, deviceId)
      if (!esActivo) {
        return {
          tipo: 'ignorado',
          razon: 'dispositivo_inactivo',
          detalle: {
            deviceIdMensaje: deviceId,
            seleccionadoId: seleccionado?.id,
            seleccionadoUid: seleccionado?.device_uid,
          },
        }
      }

      return {
        tipo: 'instantanea',
        lectura: resultado.lectura,
      }
    }

    if (subtopico === 'alertas') {
      const resultado = AlertaSchema.safeParse(mensaje.data)
      if (!resultado.success) {
        return {
          tipo: 'ignorado',
          razon: 'alerta_invalida',
          detalle: { topic: mensaje.topic, issues: resultado.error.issues },
        }
      }
      return {
        tipo: 'alerta',
        alerta: resultado.data,
      }
    }

    return {
      tipo: 'ignorado',
      razon: 'subtopico_no_procesado',
      detalle: { subtopico, topic: mensaje.topic },
    }
  } catch (err) {
    return {
      tipo: 'ignorado',
      razon: 'excepcion',
      detalle: { error: err, topic: mensaje.topic },
    }
  }
}
