import type { AnaliticaCalidadEnergia, TelemetriaLatest } from '@/core/types/telemetria'

/**
 * Estabilización del banner de penalización por energía reactiva.
 *
 * El backend emite el veredicto (`requiere_compensacion`, `penalizacion_estimada_ars`) muestra a
 * muestra, y se abstiene —devolviendo `null`— cuando la potencia activa cae por debajo de su
 * umbral de medición (`docs/contratos-api.md` §3.1.1). En cargas intermitentes eso alterna entre
 * lecturas consecutivas y hacía aparecer y desaparecer el banner varias veces por minuto.
 *
 * Este módulo NO recalcula el veredicto (regla Thin Client): sólo decide *cuándo mostrar* el que
 * ya emitió el backend, exigiendo que la condición se sostenga. Es un reductor puro —sin timers
 * ni `Date.now()`— para que la histéresis sea determinística y testeable.
 */

/** Muestras positivas consecutivas necesarias para encender el banner. */
export const MUESTRAS_PARA_ENCENDER = 3

/** Muestras negativas consecutivas necesarias para apagarlo (asimétrico: cuesta más apagar). */
export const MUESTRAS_PARA_APAGAR = 8

export type EstadoBannerPenalizacion = {
  visible: boolean
  /** Última analítica con veredicto positivo: congela el contenido mientras el banner está visible. */
  datos: AnaliticaCalidadEnergia | null
  consecutivasPositivas: number
  consecutivasNegativas: number
}

export function estadoInicialPenalizacion(): EstadoBannerPenalizacion {
  return { visible: false, datos: null, consecutivasPositivas: 0, consecutivasNegativas: 0 }
}

/**
 * Una muestra es positiva sólo si el backend exige compensación **y** cuantificó el cargo.
 * Sin monto no hay auditoría financiera que mostrar.
 */
export function esVeredictoPenalizacion(
  analitica: AnaliticaCalidadEnergia | null | undefined,
): analitica is AnaliticaCalidadEnergia {
  return (
    analitica !== null &&
    analitica !== undefined &&
    analitica.requiere_compensacion &&
    analitica.penalizacion_estimada_ars !== null &&
    !analitica.razon_no_recomendacion
  )
}

/** Aplica una muestra al estado del banner y devuelve el estado siguiente (no muta el previo). */
export function evaluarPenalizacion(
  previo: EstadoBannerPenalizacion,
  analitica: AnaliticaCalidadEnergia | null | undefined,
): EstadoBannerPenalizacion {
  if (esVeredictoPenalizacion(analitica)) {
    const consecutivasPositivas = previo.consecutivasPositivas + 1
    return {
      visible: previo.visible || consecutivasPositivas >= MUESTRAS_PARA_ENCENDER,
      datos: analitica,
      consecutivasPositivas,
      consecutivasNegativas: 0,
    }
  }

  const consecutivasNegativas = previo.consecutivasNegativas + 1
  const apagar = consecutivasNegativas >= MUESTRAS_PARA_APAGAR
  return {
    visible: previo.visible && !apagar,
    datos: apagar ? null : previo.datos,
    consecutivasPositivas: 0,
    consecutivasNegativas,
  }
}

/**
 * Extrae la analítica vigente de una respuesta `/latest`: el bloque de nivel superior tiene
 * prioridad sobre el embebido en la lectura instantánea (el WS sólo transporta este último).
 */
export function analiticaDeTelemetria(
  ultima: TelemetriaLatest | null | undefined,
): AnaliticaCalidadEnergia | null {
  return ultima?.analitica ?? ultima?.instantanea?.analitica ?? null
}
