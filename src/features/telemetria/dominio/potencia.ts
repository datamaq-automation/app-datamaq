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
