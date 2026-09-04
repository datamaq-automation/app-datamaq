import { computed, ref, watch, type ComputedRef } from 'vue'

import type { AnaliticaCalidadEnergia, TelemetriaLatest } from '@/core/types/telemetria'
import {
  analiticaDeTelemetria,
  estadoInicialPenalizacion,
  evaluarPenalizacion,
  type EstadoBannerPenalizacion,
} from '@/features/telemetria/dominio/penalizacionReactiva'

export type PenalizacionReactiva = {
  /** Si el banner de auditoría financiera debe estar visible. */
  visible: ComputedRef<boolean>
  /** Analítica congelada que alimenta el banner mientras está visible. */
  datos: ComputedRef<AnaliticaCalidadEnergia | null>
}

/**
 * Aplica la histéresis de `dominio/penalizacionReactiva` sobre el flujo de telemetría.
 *
 * Cada nueva respuesta `/latest` o mensaje WS `inst` reemplaza el objeto `ultima` del store, así
 * que se observa esa identidad —y no la analítica— para contar una muestra por lectura, incluso
 * cuando el veredicto repetido es idéntico (por ejemplo, `null` tras `null`).
 */
export function usePenalizacionReactiva(
  obtenerUltima: () => TelemetriaLatest | null,
  obtenerDispositivoId: () => string | null,
): PenalizacionReactiva {
  const estado = ref<EstadoBannerPenalizacion>(estadoInicialPenalizacion())

  // Cambiar de dispositivo no debe arrastrar el veredicto del anterior.
  watch(obtenerDispositivoId, () => {
    estado.value = estadoInicialPenalizacion()
  })

  watch(
    obtenerUltima,
    (ultima) => {
      estado.value = evaluarPenalizacion(estado.value, analiticaDeTelemetria(ultima))
    },
    { immediate: true, flush: 'sync' },
  )

  return {
    visible: computed(() => estado.value.visible),
    datos: computed(() => estado.value.datos),
  }
}
