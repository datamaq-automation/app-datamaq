import { onUnmounted, ref, watch, type Ref } from 'vue'

import { listarResumenHistoricoNodo, obtenerResumenNodo } from '@/core/services/telemetry'
import type { NodoResumen } from '@/core/types/plantaUnifilar'
import type { LecturaConOrigen } from '@/features/telemetria/dominio/ventanaTelemetria'
import { nodoHistoricoALecturas } from '@/features/telemetria/dominio/telemetriaNodo'
import { FALLBACK_POLL_INTERVAL_MS, HORAS_HISTORICO_DEFAULT } from '@/shared/config/constants'
import { logError, logInfo } from '@/shared/utils/logger'

export interface TelemetriaNodo {
  resumen: Ref<NodoResumen | null>
  lecturas: Ref<LecturaConOrigen[]>
  cargando: Ref<boolean>
  error: Ref<string | null>
  recargar: () => Promise<void>
}

/**
 * Telemetría agregada de un nodo unifilar (real o virtual): sin WS en vivo propio (el MQTT del
 * backend publica por dispositivo, no por nodo agregado), así que se refresca por polling —
 * mismo intervalo que el fallback del dashboard por dispositivo.
 */
export function useTelemetriaNodo(
  plantaId: Ref<string | null>,
  nodoId: Ref<string | null>,
  horas: Ref<number> = ref(HORAS_HISTORICO_DEFAULT),
): TelemetriaNodo {
  const resumen = ref<NodoResumen | null>(null)
  const lecturas = ref<LecturaConOrigen[]>([]) as Ref<LecturaConOrigen[]>
  const cargando = ref(false)
  const error = ref<string | null>(null)

  let cargarCount = 0
  async function recargar(): Promise<void> {
    if (!plantaId.value || !nodoId.value) {
      resumen.value = null
      lecturas.value = []
      return
    }
    cargarCount++
    cargando.value = true
    error.value = null
    logInfo('telemetria_nodo:cargar_iniciado', {
      nodoId: nodoId.value,
      plantaId: plantaId.value,
      horas: horas.value,
      llamadaNum: cargarCount,
    })
    try {
      const [resumenResp, historicoResp] = await Promise.all([
        obtenerResumenNodo(plantaId.value, nodoId.value),
        listarResumenHistoricoNodo(plantaId.value, nodoId.value, horas.value),
      ])
      resumen.value = resumenResp
      lecturas.value = nodoHistoricoALecturas(historicoResp, nodoId.value)

      const lecturasCargadas = lecturas.value
      let potenciaMin = Infinity
      let potenciaMax = -Infinity
      let potenciaSum = 0
      let puntoCon92MW: LecturaConOrigen | null = null

      for (const lectura of lecturasCargadas) {
        const p = lectura.potencia_activa_total_W
        if (p !== null) {
          potenciaMin = Math.min(potenciaMin, p)
          potenciaMax = Math.max(potenciaMax, p)
          potenciaSum += p
          if (p > 91_000_000 && p < 93_000_000) {
            puntoCon92MW = lectura
          }
        }
      }

      const potenciaPromedio =
        lecturasCargadas.length > 0 ? potenciaSum / lecturasCargadas.length : 0

      logInfo('telemetria_nodo:datos_cargados', {
        nodoId: nodoId.value,
        dispositivosCount: resumenResp.dispositivos_ids.length,
        puntosHistorico: historicoResp.length,
        registradoEn: resumenResp.registrado_en,
        potencia_W: {
          min: potenciaMin === Infinity ? null : potenciaMin,
          max: potenciaMax === -Infinity ? null : potenciaMax,
          promedio: Math.round(potenciaPromedio),
        },
        pico92MW: puntoCon92MW
          ? {
              registradoEn: puntoCon92MW.registrado_en,
              potenciaW: puntoCon92MW.potencia_activa_total_W,
              origen: puntoCon92MW.origen,
            }
          : null,
      })
    } catch (e) {
      // Sin esto, un fetch fallido deja pegados los datos del último nodo que sí cargó bien —
      // la card seguiría mostrando números reales pero de otro nodo, sin ningún indicio de error.
      resumen.value = null
      lecturas.value = []
      error.value = e instanceof Error ? e.message : 'Error al cargar la telemetría del nodo'
      logError('telemetria_nodo:error_cargar', { error: error.value, nodoId: nodoId.value })
    } finally {
      cargando.value = false
    }
  }

  let timer: ReturnType<typeof setInterval> | null = null
  function iniciarPolling(): void {
    if (timer) return
    timer = setInterval(() => {
      void recargar()
    }, FALLBACK_POLL_INTERVAL_MS)
  }
  function detenerPolling(): void {
    if (timer) {
      clearInterval(timer)
      timer = null
    }
  }

  watch(
    [plantaId, nodoId],
    () => {
      void recargar()
    },
    { immediate: true },
  )
  watch(horas, () => {
    void recargar()
  })

  iniciarPolling()
  onUnmounted(() => {
    detenerPolling()
  })

  return { resumen, lecturas, cargando, error, recargar }
}
