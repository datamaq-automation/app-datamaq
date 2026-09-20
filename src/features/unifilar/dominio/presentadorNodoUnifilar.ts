import type { Dispositivo } from '@/core/types/dispositivo'
import type { TelemetriaLatest } from '@/core/types/telemetria'
import type { AlimentadorUnifilar, TopologiaUnifilar } from '@/features/unifilar/types/unifilar'

export interface AlimentadorConTelemetria extends AlimentadorUnifilar {
  dispositivo_asociado: Dispositivo | null
  telemetria_en_vivo: TelemetriaLatest | null
}

export interface DatoNodo {
  etiqueta: string
  valor: string
}

export type NodoDetalleDTO =
  | {
      tipo: 'acometida'
      titulo: string
      subtitulo: string
      datos: DatoNodo[]
    }
  | {
      tipo: 'transformador'
      titulo: string
      subtitulo: string
      datos: DatoNodo[]
    }
  | {
      tipo: 'tgbt'
      titulo: string
      subtitulo: string
      datos: DatoNodo[]
    }
  | {
      tipo: 'capacitor'
      titulo: string
      subtitulo: string
      datos: DatoNodo[]
    }
  | {
      tipo: 'seccional'
      titulo: string
      subtitulo: string
      alimentador?: AlimentadorConTelemetria
      datos: DatoNodo[]
    }
  | {
      tipo: 'carga'
      titulo: string
      subtitulo: string
      datos: DatoNodo[]
    }

export interface ContextoPresentacionNodo {
  nodoId: string | null
  topologia: TopologiaUnifilar
  alimentadoresConTelemetria: AlimentadorConTelemetria[]
  potenciaActivaTotalPlantaW: number
  potenciaAparenteTotalPlantaVA: number
  cargaTrafoPorcentaje: number
  cargaBarraPorcentaje: number
}

/**
 * Función de dominio que genera el DTO de presentación para el nodo seleccionado
 * en el diagrama unifilar.
 */
export function presentarNodoSeleccionado(
  contexto: ContextoPresentacionNodo,
): NodoDetalleDTO | null {
  const {
    nodoId,
    topologia,
    alimentadoresConTelemetria,
    potenciaActivaTotalPlantaW,
    potenciaAparenteTotalPlantaVA,
    cargaTrafoPorcentaje,
    cargaBarraPorcentaje,
  } = contexto

  if (!nodoId) return null

  if (nodoId === 'acometida') {
    return {
      tipo: 'acometida',
      titulo: 'Acometida Media Tensión (13.2 kV)',
      subtitulo: 'Red de Distribución Externa 50 Hz',
      datos: [
        { etiqueta: 'Tensión de Entrada', valor: '13.2 kV' },
        { etiqueta: 'Frecuencia Nominal', valor: '50 Hz' },
        { etiqueta: 'Nivel Cortocircuito Red', valor: '350 MVA' },
        { etiqueta: 'Protección MT', valor: 'Celda SF6 / 50-51' },
      ],
    }
  }

  if (nodoId === 'trafo') {
    const datos: DatoNodo[] = [
      { etiqueta: 'Potencia Nominal', valor: `${topologia.trafo.potencia_kVA} kVA` },
      {
        etiqueta: 'Relación de Transformación',
        valor: `${topologia.trafo.tension_primaria_V} V / ${topologia.trafo.tension_secundaria_V} V`,
      },
      { etiqueta: 'Grupo de Conexión', valor: topologia.trafo.grupo_conexion },
      {
        etiqueta: 'Tensión Cortocircuito (ucc)',
        valor: `${topologia.trafo.ucc_porcentaje}%`,
      },
      { etiqueta: 'Régimen de Neutro', valor: topologia.trafo.regimen_neutro },
    ]
    if (potenciaActivaTotalPlantaW > 0) {
      datos.push(
        {
          etiqueta: 'Carga Estimada Trafo',
          valor: `${cargaTrafoPorcentaje.toFixed(1)}%`,
        },
        {
          etiqueta: 'Demanda Aparente Total',
          valor: `${(potenciaAparenteTotalPlantaVA / 1000).toFixed(1)} kVA`,
        },
      )
    }
    return {
      tipo: 'transformador',
      titulo: `Transformador Principal ${topologia.trafo.tag}`,
      subtitulo: `${topologia.trafo.potencia_kVA} kVA · ${topologia.trafo.grupo_conexion}`,
      datos,
    }
  }

  if (nodoId === 'tgbt') {
    const datos: DatoNodo[] = [
      {
        etiqueta: 'Tensión Nominal',
        valor: `${topologia.tgbt.tension_nominal_V} V (3F+N+PE)`,
      },
      {
        etiqueta: 'Capacidad de Barra (In)',
        valor: `${topologia.tgbt.corriente_barra_A} A`,
      },
      {
        etiqueta: 'Cortocircuito Admisible (Icw)',
        valor: `${topologia.tgbt.icw_kA} kA / 1s`,
      },
      {
        etiqueta: 'Interruptor General (Q0)',
        valor: `${topologia.interruptor_general.tipo} - ${topologia.interruptor_general.in_A}A`,
      },
    ]
    if (potenciaActivaTotalPlantaW > 0) {
      datos.push(
        {
          etiqueta: 'Demanda Activa Total',
          valor: `${(potenciaActivaTotalPlantaW / 1000).toFixed(1)} kW`,
        },
        {
          etiqueta: 'Carga Barra Colectora',
          valor: `${cargaBarraPorcentaje.toFixed(1)}%`,
        },
      )
    }
    return {
      tipo: 'tgbt',
      titulo: `Barra Colectora Principal ${topologia.tgbt.tag}`,
      subtitulo: `${topologia.tgbt.fases} · ${topologia.tgbt.tension_nominal_V} V`,
      datos,
    }
  }

  if (nodoId === 'capacitor') {
    return {
      tipo: 'capacitor',
      titulo: `Banco de Capacitores ${topologia.banco_capacitores.tag}`,
      subtitulo: `${topologia.banco_capacitores.potencia_kvar} kVAr Automático`,
      datos: [
        {
          etiqueta: 'Potencia Reactiva',
          valor: `${topologia.banco_capacitores.potencia_kvar} kVAr`,
        },
        {
          etiqueta: 'Reactancia de Desintonía',
          valor: `${topologia.banco_capacitores.reactancia_desintonia_hz} Hz (p = 7%)`,
        },
        {
          etiqueta: 'Corriente Nominal',
          valor: `${topologia.banco_capacitores.in_A} A`,
        },
        {
          etiqueta: 'Estado Maniobra',
          valor:
            topologia.banco_capacitores.estado_interruptor === 'cerrado'
              ? 'Conectado / En Servicio'
              : 'Desconectado',
        },
      ],
    }
  }

  const alim = alimentadoresConTelemetria.find((a) => a.id === nodoId)
  if (alim) {
    return {
      tipo: 'seccional',
      titulo: `${alim.tag} — ${alim.nombre}`,
      subtitulo: alim.destino,
      alimentador: alim,
      datos: [
        { etiqueta: 'Interruptor Automático', valor: `MCCB ${alim.calibre_in_A} A` },
        { etiqueta: 'Poder de Corte (Icu)', valor: `${alim.poder_corte_icu_kA} kA` },
        { etiqueta: 'Transformador de Corriente', valor: alim.ratio_tc || 'N/A' },
        { etiqueta: 'Conductor / Alimentador', valor: alim.cable },
        { etiqueta: 'Longitud Estimada', valor: `${alim.longitud_estimada_m} m` },
      ],
    }
  }

  return null
}
