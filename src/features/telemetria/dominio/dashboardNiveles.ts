import type { NodoResumen, NodoUnifilar } from '@/core/types/plantaUnifilar'
import { formatearRangoVentana } from '@/features/telemetria/dominio/navegacionTemporal'

export function formatearTituloPotencia(hasta: Date | null, rangoHoras: number): string {
  if (hasta) {
    return `Potencia activa (${formatearRangoVentana(hasta, rangoHoras)})`
  }
  if (rangoHoras <= 1) return 'Potencia activa (última hora)'
  if (rangoHoras <= 8) return 'Potencia activa (últimas 8 horas)'
  if (rangoHoras === 168) return 'Potencia activa (últimos 7 días)'
  return 'Potencia activa (últimas 24 horas)'
}

export function calcularUmbralWatts(kw: number | null | undefined): number | null {
  return kw != null && kw > 0 ? kw * 1000 : null
}

export function esNodoAcometidaMT(nodos: NodoUnifilar[], nodoId: string | null): boolean {
  if (!nodoId) return false
  const nodo = nodos.find((n) => n.id === nodoId)
  return nodo?.tipo === 'acometida' && nodo.nivel_tension === 'MT'
}

export function tieneDemandaMensualNodo(resumen: NodoResumen | null): boolean {
  if (!resumen) return false
  return (
    resumen.potencia_contratada_punta_kw != null ||
    resumen.potencia_contratada_fuera_punta_kw != null ||
    resumen.potencia_adquirida_punta_en_curso_kw != null ||
    resumen.potencia_adquirida_fuera_punta_en_curso_kw != null
  )
}
