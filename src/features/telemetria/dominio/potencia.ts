import {
  cargaTransformador,
  corrienteBarra,
  dimensionarBancoCapacitores,
  potenciaAparente,
  type AnaliticaCompensacion,
  type CompensacionDimensionada,
} from '@/shared/electrotecnia/potencia'

export {
  cargaTransformador,
  corrienteBarra,
  dimensionarBancoCapacitores,
  potenciaAparente,
  type AnaliticaCompensacion,
  type CompensacionDimensionada,
}

export interface DemandaPlantaCalculada {
  pTotalW: number
  qTotalVAR: number
  sTotalVA: number
}

export interface AlimentadorParaDemanda {
  estado_interruptor?: string
  telemetria_en_vivo?: {
    instantanea?: {
      potencia_activa_total_W?: number | null
      potencia_reactiva_total_VAR?: number | null
    } | null
  } | null
}

/**
 * Suma la demanda total activa, reactiva y aparente de los alimentadores activos (cerrados).
 */
export function sumarDemandaPlanta(
  alimentadores: AlimentadorParaDemanda[],
): DemandaPlantaCalculada {
  let pTotalW = 0
  let qTotalVAR = 0

  for (const alim of alimentadores) {
    if (alim.estado_interruptor === 'abierto') continue
    const inst = alim.telemetria_en_vivo?.instantanea
    if (inst) {
      if (typeof inst.potencia_activa_total_W === 'number') {
        pTotalW += inst.potencia_activa_total_W
      }
      if (typeof inst.potencia_reactiva_total_VAR === 'number') {
        qTotalVAR += inst.potencia_reactiva_total_VAR
      }
    }
  }

  const sTotalVA = potenciaAparente(pTotalW, qTotalVAR)
  return { pTotalW, qTotalVAR, sTotalVA }
}

export interface LecturaPotenciaTrifasica {
  potencia_activa_total_W?: number | null
  fase_r?: { net_active_power_W?: number | null } | null
  fase_s?: { net_active_power_W?: number | null } | null
  fase_t?: { net_active_power_W?: number | null } | null
}

export interface ResultadoCoherenciaPotencia {
  esCoherente: boolean
  pTotalW: number
  pSumaFasesW: number
  diferenciaRelativa: number
}

/**
 * Evalúa la consistencia electrotécnica entre la potencia activa total y la suma de fases.
 * Si la discrepancia supera el 5%, retorna esCoherente = false.
 */
export function verificarCoherenciaPotenciaTrifasica(
  lectura: LecturaPotenciaTrifasica,
  tolerancia: number = 0.05,
): ResultadoCoherenciaPotencia {
  const pTotal = lectura.potencia_activa_total_W ?? 0
  const pR = lectura.fase_r?.net_active_power_W ?? 0
  const pS = lectura.fase_s?.net_active_power_W ?? 0
  const pT = lectura.fase_t?.net_active_power_W ?? 0

  const pSumaFases = pR + pS + pT

  if (pTotal === 0 && pSumaFases === 0) {
    return { esCoherente: true, pTotalW: 0, pSumaFasesW: 0, diferenciaRelativa: 0 }
  }

  const baseComparacion = Math.max(Math.abs(pTotal), Math.abs(pSumaFases), 1)
  const diferenciaAbsoluta = Math.abs(pTotal - pSumaFases)
  const diferenciaRelativa = diferenciaAbsoluta / baseComparacion
  const esCoherente = diferenciaRelativa <= tolerancia

  return {
    esCoherente,
    pTotalW: pTotal,
    pSumaFasesW: pSumaFases,
    diferenciaRelativa,
  }
}
