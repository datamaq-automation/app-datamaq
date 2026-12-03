import { defineStore, getActivePinia } from 'pinia'
import { computed, ref } from 'vue'

import { ApiError } from '@/core/http/client'

import type { Dispositivo } from '@/core/types/dispositivo'
import type { NodoUnifilar, NodoResumen } from '@/core/types/plantaUnifilar'
import { construirArbolUnifilar, type ArbolUnifilar } from '@/core/dominio/arbolUnifilar'
import {
  calcularLayoutUnifilar,
  type LayoutUnifilar2D,
} from '@/features/unifilar/dominio/layoutUnifilar'
import { obtenerNodosUnifilar, obtenerResumenNodo } from '@/core/services/telemetry'
import { logError } from '@/shared/utils/logger'
import type {
  DatoNodo,
  ModoVisualizacionUnifilar,
  NodoDetalleDTO,
} from '@/features/unifilar/types/unifilar'

interface StoreDispositivosDuck {
  seleccionado?: Dispositivo | null
}

interface PiniaInterno {
  _s?: Map<string, unknown>
}

function obtenerStoreDispositivos(): StoreDispositivosDuck | null {
  const pinia = getActivePinia() as unknown as PiniaInterno | undefined
  if (!pinia?._s) return null
  return (pinia._s.get('dispositivos') as StoreDispositivosDuck | undefined) ?? null
}

const TITULOS_SUBTITULO: Record<NodoUnifilar['tipo'], string> = {
  acometida: 'ACOMETIDA',
  transformador: 'TRANSFORMADOR',
  tgbt: 'TGBT',
  seccional: 'SECCIONAL',
  carga: 'CARGA',
}

export const useUnifilarStore = defineStore('unifilar', () => {
  const topologiaConfigurada = ref(false)
  const modoVisualizacion = ref<ModoVisualizacionUnifilar>('potencia')
  const nodoSeleccionadoId = ref<string | null>(null)

  const dispositivoActivo = computed(() => obtenerStoreDispositivos()?.seleccionado ?? null)

  const plantaIdActual = ref<string | null>(null)
  /**
   * La planta pedida no existe o el usuario no tiene acceso (404 `planta_no_encontrada`): la vista
   * redirige a la planta activa en vez de mostrar un diagrama vacío.
   */
  const plantaNoPermitida = ref(false)
  const nodosReales = ref<NodoUnifilar[]>([])
  const dispositivosReales = ref<Dispositivo[]>([])
  const resumenNodoSeleccionado = ref<NodoResumen | null>(null)
  const cargandoResumen = ref(false)

  const arbolUnifilar = computed<ArbolUnifilar>(() =>
    construirArbolUnifilar(nodosReales.value, dispositivosReales.value),
  )

  const layout2D = computed<LayoutUnifilar2D>(() => calcularLayoutUnifilar(arbolUnifilar.value))

  const nodoSeleccionado = computed<NodoDetalleDTO | null>(() => {
    const nodoReal = layout2D.value.nodos.find((n) => n.id === nodoSeleccionadoId.value)
    if (!nodoReal) return null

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

    if (nodoReal.metadatos_placa) {
      const m = nodoReal.metadatos_placa
      if (m.potencia_nominal_kva != null) {
        datos.push({ etiqueta: 'Potencia Nominal', valor: `${m.potencia_nominal_kva} kVA` })
      }
      if (m.relacion_tension_kv != null) {
        datos.push({ etiqueta: 'Relación Tensión', valor: String(m.relacion_tension_kv) })
      }
      if (m.vsc_porcentaje != null) {
        datos.push({ etiqueta: 'Tensión Cortocircuito (Vsc)', valor: `${m.vsc_porcentaje}%` })
      }
      if (m.grupo_conexion != null) {
        datos.push({ etiqueta: 'Grupo Conexión', valor: String(m.grupo_conexion) })
      }
      if (m.corriente_barra_a != null) {
        datos.push({ etiqueta: 'Corriente de Barra', valor: `${m.corriente_barra_a} A` })
      }
      if (m.icw_ka != null) {
        datos.push({ etiqueta: 'Icw (1s)', valor: `${m.icw_ka} kA` })
      }
      if (m.proteccion_in_a != null) {
        datos.push({ etiqueta: 'Protección In', valor: `${m.proteccion_in_a} A` })
      }
      if (m.categoria_tarifaria != null) {
        datos.push({ etiqueta: 'Categoría Tarifaria', valor: String(m.categoria_tarifaria) })
      }
    }

    if (nodoReal.interruptor_cabecera) {
      const ic = nodoReal.interruptor_cabecera
      const partes: string[] = [ic.tag]
      if (ic.tipo) partes.push(ic.tipo)
      if (ic.in_a != null) partes.push(`${ic.in_a} A`)
      if (ic.icu_ka != null) partes.push(`${ic.icu_ka} kA`)
      if (ic.estado) partes.push(`(${ic.estado})`)
      datos.push({
        etiqueta: 'Interruptor Cabecera',
        valor: partes.join(' · '),
      })
    }

    const sufijoPasante = nodoReal.es_pasante ? ' · (Pasante)' : ''
    const nivelTension = nodoReal.nivel_tension ? ` · ${nodoReal.nivel_tension}` : ''

    return {
      tipo: nodoReal.tipo,
      titulo: nodoReal.nombre,
      subtitulo: `Nodo unifilar · ${TITULOS_SUBTITULO[nodoReal.tipo]}${nivelTension}${sufijoPasante}`,
      datos,
    }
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
    plantaNoPermitida.value = false
    try {
      const res = await obtenerNodosUnifilar(plantaId)
      const storeDisp = obtenerStoreDispositivos()
      const disps = storeDisp?.seleccionado ? [storeDisp.seleccionado] : []
      await inicializarConNodos(res.planta_id, res.nodos, disps)
    } catch (e) {
      topologiaConfigurada.value = false
      plantaNoPermitida.value = !!plantaId && e instanceof ApiError && e.status === 404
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
      resumenNodoSeleccionado.value = await obtenerResumenNodo(plantaIdActual.value, id, 30)
    } catch (err) {
      logError('unifilar:error_cargar_resumen_nodo', {
        plantaId: plantaIdActual.value,
        nodoId: id,
        error: err instanceof Error ? err.message : String(err),
      })
      resumenNodoSeleccionado.value = null
    } finally {
      cargandoResumen.value = false
    }
  }

  function setModoVisualizacion(modo: ModoVisualizacionUnifilar): void {
    modoVisualizacion.value = modo
  }

  return {
    topologiaConfigurada,
    modoVisualizacion,
    nodoSeleccionadoId,
    nodoSeleccionado,
    dispositivoActivo,
    plantaIdActual,
    plantaNoPermitida,
    nodosReales,
    dispositivosReales,
    arbolUnifilar,
    layout2D,
    resumenNodoSeleccionado,
    cargandoResumen,
    inicializarConNodos,
    cargarTopologiaReal,
    seleccionarNodo,
    setModoVisualizacion,
  }
})
