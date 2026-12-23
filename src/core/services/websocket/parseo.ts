import { LecturaInstantaneaSchema } from '@/core/schemas/telemetria'
import type { LecturaInstantanea } from '@/core/types/telemetria'
import { normalizarLecturaInstantanea } from '@/core/services/websocket/normalizadores'
import { logDebug, logError, logInfo, logWarn } from '@/shared/utils/logger'

export type ResultadoParseoInst = { ok: true; lectura: LecturaInstantanea } | { ok: false }

/**
 * Parsea el payload del subtópico `inst` del WebSocket.
 *
 * Vía primaria: el backend emite el `LecturaInstantaneaDTO` normalizado (mismo contrato que
 * REST), por lo que se valida directo con `LecturaInstantaneaSchema` — fuente de verdad única.
 * Vía de fallback: para backends anteriores u otros productores crudos, delega en
 * `normalizarLecturaInstantanea` (arreglo `f` o raíz `root-n`).
 */
export function parsearMensajeInst(
  data: Record<string, unknown>,
  deviceIdDelTopic: string | null,
  receivedAt: string,
): ResultadoParseoInst {
  try {
    const dataNormalizada =
      !data['dispositivo_id'] && deviceIdDelTopic
        ? { ...data, dispositivo_id: deviceIdDelTopic }
        : data

    const directo = LecturaInstantaneaSchema.safeParse(dataNormalizada)
    if (directo.success) {
      return { ok: true, lectura: directo.data }
    }

    logDebug('ws:parseo_inst_directo_fallo', {
      issues: directo.error.issues,
      dataKeys: Object.keys(data),
    })

    if (deviceIdDelTopic === null) {
      logWarn('ws:parseo_inst_sin_device_id_topic', { dataKeys: Object.keys(data) })
      return { ok: false }
    }

    const legacy = normalizarLecturaInstantanea(data, deviceIdDelTopic, receivedAt)
    if (legacy) {
      logInfo('ws:parseo_inst_legacy_ok', {
        dispositivo_id: legacy.dispositivo_id,
        potencia_W: legacy.potencia_activa_total_W,
      })
      return { ok: true, lectura: legacy }
    }

    logWarn('ws:parseo_inst_fallo_total', {
      deviceIdFallback: deviceIdDelTopic,
      dataKeys: Object.keys(data),
    })
    return { ok: false }
  } catch (err) {
    logError('ws:parseo_inst_excepcion', { error: err, deviceIdFallback: deviceIdDelTopic })
    return { ok: false }
  }
}

const SUBTOPICOS_CONOCIDOS = ['inst', 'alertas', 'acc', 'energyio', 'status', 'event']

/** Extrae el device_id (MAC o UUID) de un topic MQTT `.../.../{mac}/{subtopico}` o `devices/{id}/inst`. */
export function extraerDeviceIdDeTopic(topic: string): string | null {
  if (!topic || typeof topic !== 'string') return null
  const partes = topic.split('/').filter(Boolean)
  if (partes.length < 2) return null
  const ultimo = partes[partes.length - 1]?.toLowerCase()
  if (ultimo && SUBTOPICOS_CONOCIDOS.includes(ultimo) && partes.length >= 2) {
    return partes[partes.length - 2] ?? null
  }
  return partes.length >= 3 ? (partes[2] ?? null) : null
}

/**
 * Extrae el subtópico MQTT (`inst`, `acc`, `energyio`, `status`, `event`).
 * El corte de comunicación y su vuelta llegan por `telemetria/alertas/{uid}`, con el equipo al final.
 */
export function extraerSubtopico(topic: string): string | null {
  if (!topic || typeof topic !== 'string') return null
  const partes = topic.split('/').filter(Boolean)
  if (partes[0] === 'telemetria' && partes[1] === 'alertas') return 'alertas'
  const ultimo = partes[partes.length - 1]?.toLowerCase()
  if (ultimo && SUBTOPICOS_CONOCIDOS.includes(ultimo)) {
    return ultimo
  }
  return partes.length >= 4 ? (partes[3] ?? null) : null
}
