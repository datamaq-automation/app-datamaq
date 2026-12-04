import type { NodoResumen, NodoUnifilar } from '@/core/types/plantaUnifilar'
import { formatearRangoVentana } from '@/features/telemetria/dominio/navegacionTemporal'

export type NivelHmiIsa101 = 1 | 2 | 3 | 4 | 'todos'

export interface InfoNivelHmi {
  titulo: string
  descripcion: string
}

export const NIVELES_HMI_INFO: Record<NivelHmiIsa101, InfoNivelHmi> = {
  todos: {
    titulo: 'Vista Integrada Completa',
    descripcion: 'Supervisión continua con todos los bloques operativos disponibles.',
  },
  1: {
    titulo: 'Nivel 1: Panorama Global de Planta',
    descripcion:
      'Conciencia situacional macro: KPIs consolidados, estado del enlace y potencia activa de acometida.',
  },
  2: {
    titulo: 'Nivel 2: Supervisión por Centro de Carga / Transformador',
    descripcion: 'Control seccional de distribución y demanda cuarto-horaria de centros de carga.',
  },
  3: {
    titulo: 'Nivel 3: Detalle de Equipo / Analizador puntual',
    descripcion:
      'Inspección metrológica de analizador o máquina: tensiones, corrientes, cos φ por fase y micro-tendencias.',
  },
  4: {
    titulo: 'Nivel 4: Diagnóstico Especializado',
    descripcion:
      'Diagnóstico de causa raíz: rotación de fases, diagrama fasorial interactivo y distorsión armónica THD.',
  },
}

export function esVisibleEnNivelHmi(
  nivelActual: NivelHmiIsa101,
  nivelesPermitidos: NivelHmiIsa101[],
): boolean {
  if (nivelActual === 'todos') return true
  return nivelesPermitidos.includes(nivelActual)
}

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
