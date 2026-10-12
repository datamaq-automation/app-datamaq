import { onUnmounted, ref, watch, type Ref } from 'vue'
import axios from 'axios'

import { listarResumenHistoricoNodo, obtenerResumenNodo } from '@/core/services/telemetry'
import type { NodoResumen } from '@/core/types/plantaUnifilar'
import type { LecturaConOrigen } from '@/features/telemetria/dominio/ventanaTelemetria'
import { nodoHistoricoALecturas } from '@/features/telemetria/dominio/telemetriaNodo'
import { FALLBACK_POLL_INTERVAL_MS, HORAS_HISTORICO_DEFAULT } from '@/shared/config/constants'
import { logDebug, logError } from '@/shared/utils/logger'

export interface TelemetriaNodo {
  resumen: Ref<NodoResumen | null>
  lecturas: Ref<LecturaConOrigen[]>
  cargando: Ref<boolean>
  error: Ref<string | null>
  /** Corte de retención del nodo (`X-Datos-Desde`); `null` = sin corte conocido. */
  datosDesde: Ref<Date | null>
  /** Techo de referencia del eje Y del nodo (`X-Potencia-Referencia-W`); `null` = sin referencia. */
  potenciaReferenciaW: Ref<number | null>
  recargar: () => Promise<void>
}

/**
 * Telemetría agregada de un nodo unifilar (real o virtual): sin WS en vivo propio (el MQTT del
 * backend publica por dispositivo, no por nodo agregado), así que se refresca por polling —
 * mismo intervalo que el fallback del dashboard por dispositivo.
 *
 * `hasta` fija la posición de la ventana del gráfico (`null` = en vivo). En modo histórico el
 * polling refresca solo el resumen (la tarjeta de última lectura), no la serie (D5).
 */
export function useTelemetriaNodo(
  plantaId: Ref<string | null>,
  nodoId: Ref<string | null>,
  horas: Ref<number> = ref(HORAS_HISTORICO_DEFAULT),
  hasta: Ref<Date | null> = ref(null),
): TelemetriaNodo {
  const resumen = ref<NodoResumen | null>(null)
  const lecturas = ref<LecturaConOrigen[]>([]) as Ref<LecturaConOrigen[]>
  const cargando = ref(false)
  const error = ref<string | null>(null)
  const datosDesde = ref<Date | null>(null)
  const potenciaReferenciaW = ref<number | null>(null)

  // Token de secuencia: con ◀ ◀ rápidos, una respuesta tardía no pisa la de la ventana más nueva.
  let secuencia = 0
  let controller: AbortController | null = null

  async function recargar(): Promise<void> {
    controller?.abort()
    controller = new AbortController()
    const signal = controller.signal

    const solicitudId = ++secuencia
    if (!plantaId.value || !nodoId.value) {
      resumen.value = null
      lecturas.value = []
      datosDesde.value = null
      potenciaReferenciaW.value = null
      cargando.value = false
      return
    }
    cargando.value = true
    error.value = null
    logDebug('telemetria_nodo:cargar_iniciado', {
      nodoId: nodoId.value,
      plantaId: plantaId.value,
      horas: horas.value,
      hasta: hasta.value,
    })
    try {
      const [resumenResp, historicoResp] = await Promise.all([
        obtenerResumenNodo(plantaId.value, nodoId.value, 30, signal),
        listarResumenHistoricoNodo(plantaId.value, nodoId.value, horas.value, hasta.value, signal),
      ])
      if (solicitudId !== secuencia) return
      resumen.value = resumenResp
      lecturas.value = nodoHistoricoALecturas(historicoResp.items, nodoId.value)
      datosDesde.value = historicoResp.datosDesde
      potenciaReferenciaW.value = historicoResp.potenciaReferenciaW
      logDebug('telemetria_nodo:datos_cargados', {
        nodoId: nodoId.value,
        dispositivosCount: resumenResp.dispositivos_ids.length,
        puntosHistorico: historicoResp.items.length,
        registradoEn: resumenResp.registrado_en,
      })
    } catch (e) {
      if (
        axios.isCancel(e) ||
        (e instanceof Error && (e.name === 'AbortError' || e.name === 'CanceledError'))
      ) {
        return
      }
      if (solicitudId !== secuencia) return
      // Sin esto, un fetch fallido deja pegados los datos del último nodo que sí cargó bien —
      // la card seguiría mostrando números reales pero de otro nodo, sin ningún indicio de error.
      resumen.value = null
      lecturas.value = []
      datosDesde.value = null
      potenciaReferenciaW.value = null
      error.value = e instanceof Error ? e.message : 'Error al cargar la telemetría del nodo'
      logError('telemetria_nodo:error_cargar', { error: error.value, nodoId: nodoId.value })
    } finally {
      if (solicitudId === secuencia) cargando.value = false
    }
  }

  /** Tick de polling en modo histórico: solo la última lectura del nodo, la serie queda fija. */
  async function recargarResumen(): Promise<void> {
    if (!plantaId.value || !nodoId.value) return
    try {
      resumen.value = await obtenerResumenNodo(plantaId.value, nodoId.value)
    } catch (e) {
      logError('telemetria_nodo:error_resumen', { error: String(e), nodoId: nodoId.value })
    }
  }

  let timer: ReturnType<typeof setInterval> | null = null
  function iniciarPolling(): void {
    if (timer) return
    timer = setInterval(() => {
      void (hasta.value === null ? recargar() : recargarResumen())
    }, FALLBACK_POLL_INTERVAL_MS)
  }
  function detenerPolling(): void {
    if (timer) {
      clearInterval(timer)
      timer = null
    }
  }

  watch(
    [plantaId, nodoId, horas, hasta],
    () => {
      void recargar()
    },
    { immediate: true },
  )

  iniciarPolling()
  onUnmounted(() => {
    detenerPolling()
    controller?.abort()
  })

  return { resumen, lecturas, cargando, error, datosDesde, potenciaReferenciaW, recargar }
}
