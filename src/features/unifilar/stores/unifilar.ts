import { defineStore, getActivePinia } from 'pinia'
import { computed, ref } from 'vue'

import type { Dispositivo } from '@/core/types/dispositivo'
import type { TelemetriaLatest } from '@/core/types/telemetria'
import type { NodoUnifilar, NodoResumen } from '@/core/types/plantaUnifilar'
import {
  construirArbolUnifilar,
  type ArbolUnifilar,
} from '@/features/telemetria/dominio/arbolUnifilar'
import {
  calcularLayoutUnifilar,
  type LayoutUnifilar2D,
} from '@/features/unifilar/dominio/layoutUnifilar'
import { obtenerNodosUnifilar, obtenerResumenNodo } from '@/core/services/telemetry'
import type {
  ModoVisualizacionUnifilar,
  TopologiaUnifilar,
} from '@/features/unifilar/types/unifilar'
import { TOPOLOGIA_INICIAL } from '@/features/unifilar/data/semillaPlantaGarin'
import {
  cargaTransformador,
  corrienteBarra,
  sumarDemandaPlanta,
} from '@/features/unifilar/dominio/potencia'
import {
  presentarNodoSeleccionado,
  type DatoNodo,
  type NodoDetalleDTO,
} from '@/features/unifilar/dominio/presentadorNodoUnifilar'

interface StoreDispositivosDuck {
  seleccionado?: Dispositivo | null
}

interface StoreTelemetriaDuck {
  ultima?: TelemetriaLatest | null
}

interface PiniaInterno {
  _s?: Map<string, unknown>
}

function obtenerStoreDispositivos(): StoreDispositivosDuck | null {
  const pinia = getActivePinia() as unknown as PiniaInterno | undefined
  if (!pinia?._s) return null
  return (pinia._s.get('dispositivos') as StoreDispositivosDuck | undefined) ?? null
}

function obtenerStoreTelemetria(): StoreTelemetriaDuck | null {
  const pinia = getActivePinia() as unknown as PiniaInterno | undefined
  if (!pinia?._s) return null
  return (pinia._s.get('telemetria') as StoreTelemetriaDuck | undefined) ?? null
}

export const useUnifilarStore = defineStore('unifilar', () => {
  /**
   * El backend todavía no expone la topología real (`GET /api/v1/planta/unifilar` figura como
   * "futuras fases" en `docs/delegaciones-backend.md`). `TOPOLOGIA_INICIAL` es un fixture de
   * ejemplo (planta industrial "Garín") que se usa solo como forma de datos válida para que los
   * cómputos de este store no rompan — `topologiaConfigurada` en `false` es lo que le indica a
   * la UI que NO debe renderizarla como si fuera real (ver `UnifilarView.vue`). Cuando exista el
   * endpoint, reemplazar este `ref` fijo por una carga real y setear `topologiaConfigurada` según
   * la respuesta.
   */
  const topologia = ref<TopologiaUnifilar>(JSON.parse(JSON.stringify(TOPOLOGIA_INICIAL)))
  const topologiaConfigurada = ref(false)
  const modoVisualizacion = ref<ModoVisualizacionUnifilar>('potencia')
  const nodoSeleccionadoId = ref<string | null>(null)

  const dispositivoAsociado = ref<Dispositivo | null>(null)
  const telemetriaEnVivo = ref<TelemetriaLatest | null>(null)

  function vincularTelemetria(disp: Dispositivo | null, telemetria: TelemetriaLatest | null): void {
    dispositivoAsociado.value = disp
    telemetriaEnVivo.value = telemetria
  }

  const dispositivoActivo = computed(
    () => dispositivoAsociado.value ?? obtenerStoreDispositivos()?.seleccionado ?? null,
  )

  // Enlazar dispositivo activo con el alimentador 1 si no está asignado
  const alimentadoresConTelemetria = computed(() => {
    const disp = dispositivoActivo.value
    const telemetria = telemetriaEnVivo.value ?? obtenerStoreTelemetria()?.ultima ?? null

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

  const demandaPlanta = computed(() => sumarDemandaPlanta(alimentadoresConTelemetria.value))

  const potenciaActivaTotalPlantaW = computed(() => demandaPlanta.value.pTotalW)
  const potenciaReactivaTotalPlantaVAR = computed(() => demandaPlanta.value.qTotalVAR)
  const potenciaAparenteTotalPlantaVA = computed(() => demandaPlanta.value.sTotalVA)

  const cargaTrafoPorcentaje = computed(() =>
    cargaTransformador(potenciaAparenteTotalPlantaVA.value, topologia.value.trafo.potencia_kVA),
  )

  const cargaBarraPorcentaje = computed(() =>
    corrienteBarra(
      potenciaAparenteTotalPlantaVA.value,
      topologia.value.tgbt.corriente_barra_A,
      topologia.value.tgbt.tension_nominal_V,
    ),
  )

  const plantaIdActual = ref<string | null>(null)
  const nodosReales = ref<NodoUnifilar[]>([])
  const dispositivosReales = ref<Dispositivo[]>([])
  const resumenNodoSeleccionado = ref<NodoResumen | null>(null)
  const cargandoResumen = ref(false)

  const arbolUnifilar = computed<ArbolUnifilar>(() =>
    construirArbolUnifilar(nodosReales.value, dispositivosReales.value),
  )

  const layout2D = computed<LayoutUnifilar2D>(() => calcularLayoutUnifilar(arbolUnifilar.value))

  const nodoSeleccionado = computed<NodoDetalleDTO | null>(() => {
    // Si coincide con un nodo de la topología real
    const nodoReal = layout2D.value.nodos.find((n) => n.id === nodoSeleccionadoId.value)
    if (nodoReal) {
      const res = resumenNodoSeleccionado.value
      const datos: DatoNodo[] = []
      if (res?.potencia_activa_total_w != null) {
        datos.push({
          etiqueta: 'Potencia Activa Total',
          valor: `${(res.potencia_activa_total_w / 1000).toFixed(2)} kW`,
        })
      }
      if (res?.potencia_reactiva_total_var != null) {
        datos.push({
          etiqueta: 'Potencia Reactiva Total',
          valor: `${(res.potencia_reactiva_total_var / 1000).toFixed(2)} kVAR`,
        })
      }
      if (res?.potencia_aparente_total_va != null) {
        datos.push({
          etiqueta: 'Potencia Aparente Total',
          valor: `${(res.potencia_aparente_total_va / 1000).toFixed(2)} kVA`,
        })
      }
      if (res?.factor_desplazamiento_total != null) {
        datos.push({
          etiqueta: 'Factor Desplazamiento (cos φ)',
          valor: res.factor_desplazamiento_total.toFixed(2),
        })
      }

      if (nodoReal.tipo === 'acometida') {
        return {
          tipo: 'acometida',
          titulo: nodoReal.nombre,
          subtitulo: `Nodo unifilar · ACOMETIDA${nodoReal.nivel_tension ? ` · ${nodoReal.nivel_tension}` : ''}`,
          datos,
        }
      }
      if (nodoReal.tipo === 'transformador') {
        return {
          tipo: 'transformador',
          titulo: nodoReal.nombre,
          subtitulo: `Nodo unifilar · TRANSFORMADOR${nodoReal.nivel_tension ? ` · ${nodoReal.nivel_tension}` : ''}`,
          datos,
        }
      }
      if (nodoReal.tipo === 'tgbt') {
        return {
          tipo: 'tgbt',
          titulo: nodoReal.nombre,
          subtitulo: `Nodo unifilar · TGBT${nodoReal.nivel_tension ? ` · ${nodoReal.nivel_tension}` : ''}`,
          datos,
        }
      }
      if (nodoReal.tipo === 'seccional') {
        return {
          tipo: 'seccional',
          titulo: nodoReal.nombre,
          subtitulo: `Nodo unifilar · SECCIONAL${nodoReal.nivel_tension ? ` · ${nodoReal.nivel_tension}` : ''}`,
          datos,
        }
      }
      return {
        tipo: 'carga',
        titulo: nodoReal.nombre,
        subtitulo: `Nodo unifilar · CARGA${nodoReal.nivel_tension ? ` · ${nodoReal.nivel_tension}` : ''}`,
        datos,
      }
    }

    return presentarNodoSeleccionado({
      nodoId: nodoSeleccionadoId.value,
      topologia: topologia.value,
      alimentadoresConTelemetria: alimentadoresConTelemetria.value,
      potenciaActivaTotalPlantaW: potenciaActivaTotalPlantaW.value,
      potenciaAparenteTotalPlantaVA: potenciaAparenteTotalPlantaVA.value,
      cargaTrafoPorcentaje: cargaTrafoPorcentaje.value,
      cargaBarraPorcentaje: cargaBarraPorcentaje.value,
    })
  })

  async function inicializarConNodos(
    plantaId: string,
    nodos: NodoUnifilar[],
    dispositivos: Dispositivo[] = [],
  ): Promise<void> {
    plantaIdActual.value = plantaId
    nodosReales.value = nodos
    dispositivosReales.value = dispositivos
    topologiaConfigurada.value = nodos.length > 0
  }

  async function cargarTopologiaReal(plantaId?: string): Promise<void> {
    try {
      const res = await obtenerNodosUnifilar(plantaId)
      const storeDisp = obtenerStoreDispositivos()
      const disps = storeDisp?.seleccionado ? [storeDisp.seleccionado] : []
      await inicializarConNodos(res.planta_id, res.nodos, disps)
    } catch {
      topologiaConfigurada.value = false
    }
  }

  async function seleccionarNodo(id: string | null): Promise<void> {
    nodoSeleccionadoId.value = id
    if (!id || !plantaIdActual.value) {
      resumenNodoSeleccionado.value = null
      return
    }
    cargandoResumen.value = true
    try {
      resumenNodoSeleccionado.value = await obtenerResumenNodo(plantaIdActual.value, id)
    } catch {
      resumenNodoSeleccionado.value = null
    } finally {
      cargandoResumen.value = false
    }
  }

  function setModoVisualizacion(modo: ModoVisualizacionUnifilar): void {
    modoVisualizacion.value = modo
  }

  function alternarEstadoInterruptorAlimentador(alimId: string): void {
    const item = topologia.value.alimentadores.find((a) => a.id === alimId)
    if (item) {
      item.estado_interruptor = item.estado_interruptor === 'cerrado' ? 'abierto' : 'cerrado'
    }
  }

  function asociarDispositivoAlimentador(alimId: string, deviceUid: string | null): void {
    const item = topologia.value.alimentadores.find((a) => a.id === alimId)
    if (item) {
      item.device_uid = deviceUid
    }
  }

  return {
    topologia,
    topologiaConfigurada,
    modoVisualizacion,
    nodoSeleccionadoId,
    nodoSeleccionado,
    dispositivoActivo,
    dispositivoAsociado,
    telemetriaEnVivo,
    alimentadoresConTelemetria,
    potenciaActivaTotalPlantaW,
    potenciaReactivaTotalPlantaVAR,
    potenciaAparenteTotalPlantaVA,
    cargaTrafoPorcentaje,
    cargaBarraPorcentaje,
    plantaIdActual,
    nodosReales,
    dispositivosReales,
    arbolUnifilar,
    layout2D,
    resumenNodoSeleccionado,
    cargandoResumen,
    inicializarConNodos,
    cargarTopologiaReal,
    vincularTelemetria,
    seleccionarNodo,
    setModoVisualizacion,
    alternarEstadoInterruptorAlimentador,
    asociarDispositivoAlimentador,
  }
})
