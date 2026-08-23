import { defineStore } from 'pinia'
import { computed, ref } from 'vue'

import type { ModoVisualizacionUnifilar, TopologiaUnifilar } from '@/core/types/unifilar'
import { useDispositivosStore } from '@/features/telemetria/stores/dispositivos'
import { useTelemetriaStore } from '@/features/telemetria/stores/telemetria'

const TOPOLOGIA_INICIAL: TopologiaUnifilar = {
  planta_id: 'planta-principal-01',
  nombre_planta: 'Planta Industrial Garín',
  tension_mt_V: 13200,
  frecuencia_hz: 50,
  trafo: {
    tag: 'TR-01',
    potencia_kVA: 1000,
    tension_primaria_V: 13200,
    tension_secundaria_V: 400,
    grupo_conexion: 'Dyn11',
    ucc_porcentaje: 4.0,
    regimen_neutro: 'TN-S',
  },
  interruptor_general: {
    tag: 'Q0',
    tipo: 'ACB Bastidor Abierto',
    in_A: 1600,
    icu_kA: 50,
    estado: 'cerrado',
  },
  tgbt: {
    tag: 'TGBT-PPAL',
    tension_nominal_V: 380,
    corriente_barra_A: 1600,
    icw_kA: 50,
    frecuencia_hz: 50,
    fases: '3F + N + PE',
  },
  banco_capacitores: {
    tag: 'Q-CAP',
    potencia_kvar: 150,
    reactancia_desintonia_hz: 189,
    in_A: 216,
    estado_interruptor: 'cerrado',
  },
  alimentadores: [
    {
      id: 'alim-01',
      tag: 'Q01',
      nombre: 'TS-PROD (Inyección & Línea Principal)',
      tipo: 'seccional',
      device_uid: null,
      estado_interruptor: 'cerrado',
      calibre_in_A: 400,
      poder_corte_icu_kA: 36,
      ratio_tc: '400/5A',
      cable: '3x(1x185)+95 mm² Cu XLPE',
      longitud_estimada_m: 45,
      destino: 'Tablero Seccional Producción',
      orden: 1,
    },
    {
      id: 'alim-02',
      tag: 'Q02',
      nombre: 'TS-COMP (Sala de Compresores)',
      tipo: 'seccional',
      device_uid: null,
      estado_interruptor: 'cerrado',
      calibre_in_A: 250,
      poder_corte_icu_kA: 36,
      ratio_tc: '250/5A',
      cable: '3x(1x95)+50 mm² Cu XLPE',
      longitud_estimada_m: 30,
      destino: 'Tablero Seccional Compresores',
      orden: 2,
    },
    {
      id: 'alim-03',
      tag: 'Q03',
      nombre: 'TS-CLIM (Chillers & Climatización)',
      tipo: 'seccional',
      device_uid: null,
      estado_interruptor: 'cerrado',
      calibre_in_A: 160,
      poder_corte_icu_kA: 25,
      ratio_tc: '150/5A',
      cable: '3x50+25 mm² Cu XLPE',
      longitud_estimada_m: 60,
      destino: 'Tablero Seccional Climatización',
      orden: 3,
    },
    {
      id: 'alim-04',
      tag: 'Q04',
      nombre: 'TS-SERV (Servicios Auxiliares & LED)',
      tipo: 'seccional',
      device_uid: null,
      estado_interruptor: 'cerrado',
      calibre_in_A: 125,
      poder_corte_icu_kA: 25,
      ratio_tc: '100/5A',
      cable: '4x25 mm² Cu PVC',
      longitud_estimada_m: 20,
      destino: 'Tablero Seccional Servicios Auxiliares',
      orden: 4,
    },
  ],
}

export const useUnifilarStore = defineStore('unifilar', () => {
  const topologia = ref<TopologiaUnifilar>(JSON.parse(JSON.stringify(TOPOLOGIA_INICIAL)))
  const modoVisualizacion = ref<ModoVisualizacionUnifilar>('potencia')
  const nodoSeleccionadoId = ref<string | null>(null)

  const dispositivosStore = useDispositivosStore()
  const telemetriaStore = useTelemetriaStore()

  // Enlazar dispositivo activo del catálogo con el alimentador 1 si no está asignado
  const alimentadoresConTelemetria = computed(() => {
    const disp = dispositivosStore.seleccionado
    const telemetria = telemetriaStore.ultima

    return topologia.value.alimentadores.map((alim, idx) => {
      // Si coincide con el dispositivo seleccionado o es el primer alimentador por defecto
      const estaAsociado =
        (disp && alim.device_uid === disp.device_uid) ||
        (!alim.device_uid && idx === 0 && disp !== null)

      return {
        ...alim,
        dispositivo_asociado: estaAsociado ? disp : null,
        telemetria_en_vivo: estaAsociado ? telemetria : null,
      }
    })
  })

  const potenciaActivaTotalPlantaW = computed(() => {
    return alimentadoresConTelemetria.value.reduce((acc, a) => {
      if (a.estado_interruptor === 'abierto') return acc
      return acc + (a.telemetria_en_vivo?.instantanea?.potencia_activa_total_W ?? 0)
    }, 0)
  })

  const potenciaReactivaTotalPlantaVAR = computed(() => {
    return alimentadoresConTelemetria.value.reduce((acc, a) => {
      if (a.estado_interruptor === 'abierto') return acc
      return acc + (a.telemetria_en_vivo?.instantanea?.potencia_reactiva_total_VAR ?? 0)
    }, 0)
  })

  const potenciaAparenteTotalPlantaVA = computed(() => {
    const p = potenciaActivaTotalPlantaW.value
    const q = potenciaReactivaTotalPlantaVAR.value
    return Math.sqrt(p * p + q * q)
  })

  const cargaTrafoPorcentaje = computed(() => {
    const trafoKva = topologia.value.trafo.potencia_kVA
    if (!trafoKva || trafoKva <= 0) return 0
    const sKva = potenciaAparenteTotalPlantaVA.value / 1000
    return (sKva / trafoKva) * 100
  })

  const cargaBarraPorcentaje = computed(() => {
    const inBarra = topologia.value.tgbt.corriente_barra_A
    if (!inBarra || inBarra <= 0) return 0
    const vNominal = topologia.value.tgbt.tension_nominal_V || 380
    const sVa = potenciaAparenteTotalPlantaVA.value
    const iTotal = sVa / (Math.sqrt(3) * vNominal)
    return (iTotal / inBarra) * 100
  })

  const nodoSeleccionado = computed(() => {
    if (!nodoSeleccionadoId.value) return null
    if (nodoSeleccionadoId.value === 'acometida') {
      return {
        tipo: 'acometida' as const,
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
    if (nodoSeleccionadoId.value === 'trafo') {
      const datos = [
        { etiqueta: 'Potencia Nominal', valor: `${topologia.value.trafo.potencia_kVA} kVA` },
        {
          etiqueta: 'Relación de Transformación',
          valor: `${topologia.value.trafo.tension_primaria_V} V / ${topologia.value.trafo.tension_secundaria_V} V`,
        },
        { etiqueta: 'Grupo de Conexión', valor: topologia.value.trafo.grupo_conexion },
        {
          etiqueta: 'Tensión Cortocircuito (ucc)',
          valor: `${topologia.value.trafo.ucc_porcentaje}%`,
        },
        { etiqueta: 'Régimen de Neutro', valor: topologia.value.trafo.regimen_neutro },
      ]
      if (potenciaActivaTotalPlantaW.value > 0) {
        datos.push(
          {
            etiqueta: 'Carga Estimada Trafo',
            valor: `${cargaTrafoPorcentaje.value.toFixed(1)}%`,
          },
          {
            etiqueta: 'Demanda Aparente Total',
            valor: `${(potenciaAparenteTotalPlantaVA.value / 1000).toFixed(1)} kVA`,
          },
        )
      }
      return {
        tipo: 'transformador' as const,
        titulo: `Transformador Principal ${topologia.value.trafo.tag}`,
        subtitulo: `${topologia.value.trafo.potencia_kVA} kVA · ${topologia.value.trafo.grupo_conexion}`,
        datos,
      }
    }
    if (nodoSeleccionadoId.value === 'tgbt') {
      const datos = [
        {
          etiqueta: 'Tensión Nominal',
          valor: `${topologia.value.tgbt.tension_nominal_V} V (3F+N+PE)`,
        },
        {
          etiqueta: 'Capacidad de Barra (In)',
          valor: `${topologia.value.tgbt.corriente_barra_A} A`,
        },
        {
          etiqueta: 'Cortocircuito Admisible (Icw)',
          valor: `${topologia.value.tgbt.icw_kA} kA / 1s`,
        },
        {
          etiqueta: 'Interruptor General (Q0)',
          valor: `${topologia.value.interruptor_general.tipo} - ${topologia.value.interruptor_general.in_A}A`,
        },
      ]
      if (potenciaActivaTotalPlantaW.value > 0) {
        datos.push(
          {
            etiqueta: 'Demanda Activa Total',
            valor: `${(potenciaActivaTotalPlantaW.value / 1000).toFixed(1)} kW`,
          },
          {
            etiqueta: 'Carga Barra Colectora',
            valor: `${cargaBarraPorcentaje.value.toFixed(1)}%`,
          },
        )
      }
      return {
        tipo: 'tgbt' as const,
        titulo: `Barra Colectora Principal ${topologia.value.tgbt.tag}`,
        subtitulo: `${topologia.value.tgbt.fases} · ${topologia.value.tgbt.tension_nominal_V} V`,
        datos,
      }
    }
    if (nodoSeleccionadoId.value === 'capacitor') {
      return {
        tipo: 'capacitor' as const,
        titulo: `Banco de Capacitores ${topologia.value.banco_capacitores.tag}`,
        subtitulo: `${topologia.value.banco_capacitores.potencia_kvar} kVAr Automático`,
        datos: [
          {
            etiqueta: 'Potencia Reactiva',
            valor: `${topologia.value.banco_capacitores.potencia_kvar} kVAr`,
          },
          {
            etiqueta: 'Reactancia de Desintonía',
            valor: `${topologia.value.banco_capacitores.reactancia_desintonia_hz} Hz (p = 7%)`,
          },
          {
            etiqueta: 'Corriente Nominal',
            valor: `${topologia.value.banco_capacitores.in_A} A`,
          },
          {
            etiqueta: 'Estado Maniobra',
            valor:
              topologia.value.banco_capacitores.estado_interruptor === 'cerrado'
                ? 'Conectado / En Servicio'
                : 'Desconectado',
          },
        ],
      }
    }

    const alim = alimentadoresConTelemetria.value.find((a) => a.id === nodoSeleccionadoId.value)
    if (alim) {
      return {
        tipo: 'seccional' as const,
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
  })

  function seleccionarNodo(id: string | null) {
    nodoSeleccionadoId.value = id
  }

  function setModoVisualizacion(modo: ModoVisualizacionUnifilar) {
    modoVisualizacion.value = modo
  }

  function alternarEstadoInterruptorAlimentador(alimId: string) {
    const item = topologia.value.alimentadores.find((a) => a.id === alimId)
    if (item) {
      item.estado_interruptor = item.estado_interruptor === 'cerrado' ? 'abierto' : 'cerrado'
    }
  }

  function asociarDispositivoAlimentador(alimId: string, deviceUid: string | null) {
    const item = topologia.value.alimentadores.find((a) => a.id === alimId)
    if (item) {
      item.device_uid = deviceUid
    }
  }

  return {
    topologia,
    modoVisualizacion,
    nodoSeleccionadoId,
    nodoSeleccionado,
    alimentadoresConTelemetria,
    potenciaActivaTotalPlantaW,
    potenciaReactivaTotalPlantaVAR,
    potenciaAparenteTotalPlantaVA,
    cargaTrafoPorcentaje,
    cargaBarraPorcentaje,
    seleccionarNodo,
    setModoVisualizacion,
    alternarEstadoInterruptorAlimentador,
    asociarDispositivoAlimentador,
  }
})
