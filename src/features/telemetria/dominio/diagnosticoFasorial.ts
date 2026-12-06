import type { FaseDiagnostico, SecuenciaFases } from '@/core/schemas/diagnosticoFasorial'

export type Tono = 'correcto' | 'falla' | 'advertencia' | 'invertido' | 'neutro'

export interface Presentacion {
  texto: string
  tono: Tono
}

const SECUENCIAS: Record<SecuenciaFases, Presentacion> = {
  DIRECTA: { texto: 'Secuencia Directa', tono: 'correcto' },
  INVERSA: { texto: 'Secuencia Inversa', tono: 'falla' },
  INCOMPLETA: { texto: 'Secuencia incompleta', tono: 'advertencia' },
  NO_DETERMINADA: { texto: 'Secuencia no determinada', tono: 'neutro' },
}

export function presentarSecuencia(secuencia: SecuenciaFases): Presentacion {
  return SECUENCIAS[secuencia]
}

/** Asociación de cada TI con su tensión; no informa la secuencia de fases (telemetry#531). */
export function presentarRotacion(rotacionCorrecta: boolean | null): Presentacion {
  if (rotacionCorrecta === false) return { texto: 'Anomalía en TIs', tono: 'falla' }
  if (rotacionCorrecta === true) {
    return { texto: 'TIs sin indicios de anomalía (no verificado)', tono: 'neutro' }
  }
  return { texto: 'TIs sin determinar', tono: 'neutro' }
}

export function presentarEstadoTi(
  fase: Pick<FaseDiagnostico, 'estado_ti' | 'tc_invertido_180'>,
): Presentacion {
  const estado = fase.estado_ti
  if (estado?.includes('DUPLICADO')) return { texto: 'DUPLICADO', tono: 'advertencia' }
  if (estado === 'DESCONECTADO') return { texto: 'DESCONECTADO', tono: 'falla' }
  if (fase.tc_invertido_180 || estado === 'INVERTIDO') {
    return { texto: '180° INV', tono: 'invertido' }
  }
  if (estado === 'CORRECTO') return { texto: 'NORMAL', tono: 'correcto' }
  if (estado === 'SIN_DATOS') return { texto: 'SIN DATOS', tono: 'neutro' }
  return { texto: 'NO DETERMINADO', tono: 'neutro' }
}

export function formatearMedicion(valor: number | null, decimales: number, unidad = ''): string {
  return valor === null ? '—' : `${valor.toFixed(decimales)}${unidad}`
}
