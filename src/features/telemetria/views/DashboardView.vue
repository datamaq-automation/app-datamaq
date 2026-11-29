<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'

import SelectorJerarquicoDispositivo from '@/features/telemetria/components/SelectorJerarquicoDispositivo.vue'
import DiagramaFasorial from '@/features/telemetria/components/DiagramaFasorial.vue'
import EnergyChart from '@/features/telemetria/components/EnergyChart.vue'
import LatestReadingCard from '@/features/telemetria/components/LatestReadingCard.vue'
import NormativeCriteriaModal from '@/features/telemetria/components/NormativeCriteriaModal.vue'
import SgeDocumentationModal from '@/features/telemetria/components/SgeDocumentationModal.vue'
import PowerChart from '@/features/telemetria/components/PowerChart.vue'
import DemandaMensualCard from '@/features/telemetria/components/DemandaMensualCard.vue'
import PowerHistogramChart from '@/features/telemetria/components/PowerHistogramChart.vue'
import VoltageGaugesCard from '@/features/telemetria/components/VoltageGaugesCard.vue'
import DistorsionArmonicaCard from '@/features/telemetria/components/DistorsionArmonicaCard.vue'
import BannerEstadoEnlace from '@/features/telemetria/components/BannerEstadoEnlace.vue'
import TuyaNotificadorCard from '@/features/telemetria/components/TuyaNotificadorCard.vue'
import { useSeleccionTelemetria } from '@/features/telemetria/composables/useSeleccionTelemetria'
import { useVentanaTemporalUrl } from '@/features/telemetria/composables/useVentanaTemporalUrl'
import { useTelemetriaNodo } from '@/features/telemetria/composables/useTelemetriaNodo'
import { useTelemetryDashboard } from '@/features/telemetria/composables/useTelemetryDashboard'
import { useTuyaNotificador } from '@/features/telemetria/composables/useTuyaNotificador'
import { esInstalacionMonofasica } from '@/features/telemetria/dominio/configuracionFases'
import {
  desplazarVentana,
  formatearRangoVentana,
  type DireccionDesplazamiento,
} from '@/features/telemetria/dominio/navegacionTemporal'
import { useJerarquiaDispositivosStore } from '@/features/telemetria/stores/jerarquiaDispositivos'
import { tituloEnergia as calcularTituloEnergia } from '@/features/telemetria/dominio/tituloEnergia'
import { construirArbolUnifilar, obtenerNodoMTCercaAcometida } from '@/core/dominio/arbolUnifilar'
import { useMenuDesplegable } from '@/shared/composables/useMenuDesplegable'
import BaseCard from '@/shared/ui/BaseCard.vue'
import { logDebug } from '@/shared/utils/logger'

// Planta y selección viven en la ruta (`/plantas/:plantaId/dispositivos/:dispositivoId` o
// `/plantas/:plantaId/nodos/:nodoId`), no en un ref local — así cualquier componente puede disparar
// una selección sin conocer a los demás (ver useSeleccionTelemetria). Vue Router reutiliza esta
// instancia al cambiar de params: todo lo que depende de ellos es `computed`/`watch`.
const {
  plantaIdReal,
  dispositivoSeleccionadoId,
  nodoSeleccionadoId,
  seleccionarDispositivo: seleccionarDispositivoEnUrl,
  seleccionarNodo,
  irAPlantaActiva,
} = useSeleccionTelemetria()

const { dispositivos, telemetria, seleccionarDispositivo, reconectar, recargarTelemetria } =
  useTelemetryDashboard(plantaIdReal)

const jerarquia = useJerarquiaDispositivosStore()

/** Carga (y reintento manual, H-3) de la jerarquía de la planta de la ruta. */
function recargarJerarquia(): void {
  void jerarquia.cargarJerarquia(plantaIdReal.value ?? undefined)
}
onMounted(recargarJerarquia)
watch(plantaIdReal, (nueva, anterior) => {
  if (nueva !== anterior) recargarJerarquia()
})
// Planta ajena o inexistente (404 `planta_no_encontrada`): a la planta activa, sin mostrar datos.
watch(
  () => jerarquia.plantaNoPermitida,
  (noPermitida) => {
    if (noPermitida) irAPlantaActiva()
  },
)

// Ventana del gráfico de potencia: ancho (`rangoPotencia`, h) y posición (`hastaPotencia`: `null` =
// en vivo; un `Date` = modo histórico, ventana fija `[hasta - rangoPotencia, hasta]`). Aplica a
// dispositivo y a nodo, y se refleja en la URL (`?periodo=`, `?conta=`) para compartir el enlace.
const { rangoPotencia, hastaPotencia } = useVentanaTemporalUrl({
  alCambiarDesdeUrl: () => void recargarPotenciaDispositivo(),
})
// La primera carga del dispositivo (`useDeviceDataLoader`) lee la ventana del store: se siembra con
// la de la URL para que un enlace a un período no arranque en "24 h en vivo".
telemetria.ventanaHorasActiva = rangoPotencia.value
telemetria.hastaActiva = hastaPotencia.value
const rangoEnergia = ref<'30d' | '12m'>('30d')

// Telemetría por nodo (suma de dispositivos aguas abajo, ej. "Total Planta"): modo alternativo
// al dispositivo puntual, elegido desde el mismo SelectorJerarquicoDispositivo ("Σ Total").
const plantaIdActual = computed(() => plantaIdReal.value)
const nombreNodoSeleccionado = computed(() =>
  nodoSeleccionadoId.value ? jerarquia.nombreNodo(nodoSeleccionadoId.value) : '',
)
const {
  resumen: resumenNodo,
  lecturas: lecturasNodo,
  cargando: cargandoNodo,
  error: errorNodo,
  datosDesde: datosDesdeNodo,
  potenciaReferenciaW: potenciaReferenciaNodo,
} = useTelemetriaNodo(plantaIdActual, nodoSeleccionadoId, rangoPotencia, hastaPotencia)

const {
  estado: estadoTuya,
  cargando: cargandoTuya,
  error: errorTuya,
  habilitado: tuyaHabilitado,
  cargar: cargarTuya,
} = useTuyaNotificador(null)

onMounted(() => {
  if (plantaIdActual.value) {
    cargarTuya(plantaIdActual.value)
  }
})

watch(
  () => plantaIdActual.value,
  (nuevaPlanta) => {
    if (nuevaPlanta) {
      cargarTuya(nuevaPlanta)
    }
  },
)

const umbralPuntaNodo = computed(() => {
  const kw = resumenNodo.value?.potencia_contratada_punta_kw
  return kw != null && kw > 0 ? kw * 1000 : null
})

const umbralFueraPuntaNodo = computed(() => {
  const kw = resumenNodo.value?.potencia_contratada_fuera_punta_kw
  return kw != null && kw > 0 ? kw * 1000 : null
})
// Enmienda D1 (#32): la contratada entra en el techo del eje solo en la acometida MT.
const esAcometidaMTSeleccionada = computed(() => {
  const nodo = jerarquia.nodos.find((n) => n.id === nodoSeleccionadoId.value)
  return nodo?.tipo === 'acometida' && nodo.nivel_tension === 'MT'
})

const tieneDemandaMensual = computed(() => {
  const r = resumenNodo.value
  if (!r) return false
  return (
    r.potencia_contratada_punta_kw != null ||
    r.potencia_contratada_fuera_punta_kw != null ||
    r.potencia_adquirida_punta_en_curso_kw != null ||
    r.potencia_adquirida_fuera_punta_en_curso_kw != null
  )
})

// Si el nodo seleccionado tiene solo 1 dispositivo, cargar sus datos instantáneos
const dispositivoDelNodo = computed(() => {
  if (!nodoSeleccionadoId.value || !resumenNodo.value) return null
  const dispositivosIds = resumenNodo.value.dispositivos_ids ?? []
  if (dispositivosIds.length !== 1) return null
  return dispositivosIds[0]
})

watch(
  () => dispositivoDelNodo.value,
  (dispositivoId) => {
    if (dispositivoId && dispositivoId !== dispositivos.seleccionadoId) {
      logDebug('dashboard:nodo_seleccion_auto_dispositivo', {
        nodo: nodoSeleccionadoId.value,
        dispositivoDelNodo: dispositivoId,
      })
      seleccionarDispositivo(dispositivoId)
    }
  },
)

function seleccionarDispositivoDesdeSelector(id: string): void {
  seleccionarDispositivoEnUrl(id)
}

// Reconciliación con el store de dispositivos (fuente del catálogo y el default automático):
// - si la ruta trae un dispositivo válido contra el catálogo de la planta, manda sobre el default.
// - si no trae dispositivo (`/plantas/:plantaId`) o no es de esta planta, se deja que el store
//   aplique su default (catalogo[0]) y se reemplaza la URL (`replace`: no es una navegación del
//   usuario) para que el link sea compartible.
// - no se reconcilia contra el catálogo de otra planta (el de la nueva todavía se está cargando).
// - con un nodo en la ruta no se toca la selección de dispositivo (quedan en paralelo: el nodo solo
//   cambia qué bloque se muestra, no borra la selección de fondo).
watch(
  [
    () => dispositivos.catalogo,
    () => dispositivos.plantaCatalogo,
    plantaIdReal,
    dispositivoSeleccionadoId,
    nodoSeleccionadoId,
  ],
  ([catalogo, plantaCatalogo, planta, idUrl, nodoId]) => {
    if (nodoId) {
      logDebug('dashboard:modo_nodo_activo', { nodo: nodoId })
      return
    }
    if (!planta || plantaCatalogo !== planta || catalogo.length === 0) return
    const urlValida = !!idUrl && catalogo.some((d) => d.id === idUrl)
    if (urlValida && idUrl !== dispositivos.seleccionadoId) {
      logDebug('dashboard:sincronizar_url_a_store', { dispositivo: idUrl })
      seleccionarDispositivo(idUrl)
      return
    }
    if (!urlValida && dispositivos.seleccionadoId && dispositivos.seleccionadoId !== idUrl) {
      logDebug('dashboard:sincronizar_store_a_url', { dispositivo: dispositivos.seleccionadoId })
      seleccionarDispositivoEnUrl(dispositivos.seleccionadoId, { reemplazar: true })
    }
  },
  { immediate: true },
)

// Seleccionar automáticamente nodo MT si no hay dispositivo ni nodo seleccionado
const arbolUnifilar = computed(() => construirArbolUnifilar(jerarquia.nodos, dispositivos.catalogo))
watch(
  [arbolUnifilar, plantaIdReal, dispositivoSeleccionadoId, nodoSeleccionadoId],
  ([arbol, planta, dispositivo, nodo]) => {
    // Solo si no hay dispositivo ni nodo seleccionado y la jerarquía está cargada
    if (dispositivo || nodo || !planta || !arbol.raices.length) return
    // `jerarquia.nodos` puede seguir siendo el de la planta anterior mientras la nueva todavía
    // está en vuelo (la carga es async, este watch dispara antes de que resuelva): sin este
    // chequeo, `arbol` trae nodos ajenos y `seleccionarNodo` navega con un id que el backend
    // rechaza en la planta vigente (404 "el nodo no existe en el unifilar de la planta").
    if (jerarquia.plantaId !== planta) {
      logDebug('dashboard:auto_seleccionar_nodo_mt_esperando_planta', {
        plantaEnRuta: planta,
        plantaEnJerarquia: jerarquia.plantaId,
      })
      return
    }

    const nodoMT = obtenerNodoMTCercaAcometida(arbol)
    if (nodoMT) {
      logDebug('dashboard:auto_seleccionar_nodo_mt', { nodoMt: nodoMT.id, planta })
      seleccionarNodo(nodoMT.id)
    }
  },
  { immediate: true },
)

const mostrarNormativas = ref(false)
const mostrarSgeDocs = ref(false)
const {
  abierto: menuDocsAbierto,
  contenedorRef: menuDocsRef,
  alternar: alternarMenuDocs,
  cerrar: cerrarMenuDocs,
} = useMenuDesplegable()
const analisisAvanzadoAbierto = ref(false)

export type NivelHmiIsa101 = 1 | 2 | 3 | 4 | 'todos'

const nivelJerarquico = ref<NivelHmiIsa101>('todos')

const nivelesInfo: Record<NivelHmiIsa101, { titulo: string; descripcion: string }> = {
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

function seleccionarNivel(nivel: NivelHmiIsa101): void {
  nivelJerarquico.value = nivel
  if (nivel === 4) {
    analisisAvanzadoAbierto.value = true
  }
}

function esVisibleEnNivel(nivelesPermitidos: NivelHmiIsa101[]): boolean {
  if (nivelJerarquico.value === 'todos') return true
  return nivelesPermitidos.includes(nivelJerarquico.value)
}

function abrirSgeDocs(): void {
  mostrarSgeDocs.value = true
  cerrarMenuDocs()
}

function abrirNormativas(): void {
  mostrarNormativas.value = true
  cerrarMenuDocs()
}

const tituloPotencia = computed(() => {
  if (hastaPotencia.value) {
    return `Potencia activa (${formatearRangoVentana(hastaPotencia.value, rangoPotencia.value)})`
  }
  if (rangoPotencia.value <= 1) return 'Potencia activa (última hora)'
  if (rangoPotencia.value <= 8) return 'Potencia activa (últimas 8 horas)'
  if (rangoPotencia.value === 168) return 'Potencia activa (últimos 7 días)'
  return 'Potencia activa (últimas 24 horas)'
})

const tituloEnergia = computed(() =>
  calcularTituloEnergia(
    rangoEnergia.value,
    telemetria.energiasAgregadas,
    telemetria.datosDesdeEnergias,
  ),
)

// Medidor monofásico (domiciliario, D-16): la rotación de fases R-S-T y el desbalance
// trifásico no aplican con un único conductor con TI instalado.
const esMonofasico = computed(() =>
  esInstalacionMonofasica(dispositivos.seleccionado?.fases_con_ti),
)

async function alCambiarRangoPotencia(horas: number): Promise<void> {
  logDebug('dashboard:cambio_rango_potencia', {
    deviceId: dispositivos.seleccionadoId,
    rangoAnterior: rangoPotencia.value,
    nuevoRango: horas,
  })
  rangoPotencia.value = horas
  // En modo histórico se conserva `hasta`: cambia el ancho alrededor del mismo momento, en vez de
  // saltar al presente (control del usuario; "Ahora" sigue disponible para volver).
  await recargarPotenciaDispositivo()
}

async function recargarPotenciaDispositivo(): Promise<void> {
  if (dispositivos.seleccionadoId) {
    await telemetria.cargarInstantaneas(
      dispositivos.seleccionadoId,
      rangoPotencia.value,
      false,
      hastaPotencia.value,
    )
  }
}

// El nodo recarga solo por su `watch` sobre `hastaPotencia`; el dispositivo, acá.
async function alDesplazarVentana(direccion: DireccionDesplazamiento): Promise<void> {
  hastaPotencia.value = desplazarVentana(
    hastaPotencia.value,
    rangoPotencia.value,
    direccion,
    Date.now(),
  )
  logDebug('dashboard:desplazar_ventana_potencia', {
    direccion,
    hasta: hastaPotencia.value?.toISOString() ?? 'vivo',
  })
  await recargarPotenciaDispositivo()
}

async function alVolverAhora(): Promise<void> {
  hastaPotencia.value = null
  await recargarPotenciaDispositivo()
}

async function alCambiarRangoEnergia(rango: '30d' | '12m', dias: number): Promise<void> {
  rangoEnergia.value = rango
  if (dispositivos.seleccionadoId) {
    const granularidad = rango === '12m' ? 'month' : 'day'
    await telemetria.cargarEnergiasAgregadas(dispositivos.seleccionadoId, granularidad, dias)
  }
}
</script>

<template>
  <div class="p-3 sm:p-4">
    <!-- Monitor de Enlace Accesible No Intrusivo (ISO 9241-210 & 220) -->
    <BannerEstadoEnlace
      v-if="telemetria.desconectado || telemetria.conectando"
      class="mb-3"
      :estado="
        telemetria.conectado ? 'conectado' : telemetria.conectando ? 'conectando' : 'desconectado'
      "
      @reconectar="reconectar"
    />

    <!-- Banner de Estado del Enlace No Intrusivo (ISO 9241-210 / 220) -->
    <div
      data-test="banner-estado-enlace-contenedor"
      role="status"
      aria-live="polite"
      class="mb-4 flex flex-wrap items-center gap-3 pointer-events-auto"
    >
      <span
        data-test="estado-conexion"
        class="inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-medium transition-colors"
        :class="{
          'bg-dm-success/15 text-dm-success': telemetria.conectado,
          'bg-dm-warning/15 text-dm-warning': telemetria.conectando,
          'bg-dm-danger/15 text-dm-danger': telemetria.desconectado,
        }"
      >
        <span class="relative flex h-2 w-2">
          <span
            v-if="telemetria.conectado"
            class="absolute inline-flex h-full w-full animate-ping rounded-full bg-dm-success opacity-75"
          />
          <span
            class="relative inline-flex h-2 w-2 rounded-full"
            :class="{
              'bg-dm-success': telemetria.conectado,
              'bg-dm-warning animate-pulse': telemetria.conectando,
              'bg-dm-danger': telemetria.desconectado,
            }"
          />
        </span>
        {{
          telemetria.conectado
            ? 'En vivo'
            : telemetria.conectando
              ? 'Conectando...'
              : 'Desconectado'
        }}
      </span>

      <!-- Botón de Reconexión Manual cuando está desconectado (touch target industrial >=48px) -->
      <button
        v-if="telemetria.desconectado"
        data-test="boton-reconectar"
        type="button"
        class="inline-flex min-h-[48px] sm:min-h-0 items-center gap-1.5 rounded-lg border border-dm-primary/30 bg-dm-primary/10 px-2.5 py-1 text-xs font-semibold text-dm-primary transition-all duration-150 ease-out hover:bg-dm-primary/20 active:scale-95 cursor-pointer touch-manipulation"
        @click="reconectar"
      >
        <svg
          class="h-3.5 w-3.5"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          stroke-width="2"
        >
          <path
            stroke-linecap="round"
            stroke-linejoin="round"
            d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
          />
        </svg>
        <span>Reconectar</span>
      </button>

      <!-- Menú de Documentación (agrupa Guías SGE y Criterios Normativos) -->
      <div ref="menuDocsRef" class="relative ml-auto" @keydown.escape="cerrarMenuDocs">
        <button
          data-test="btn-abrir-menu-docs"
          type="button"
          class="inline-flex items-center gap-1.5 rounded-lg border border-dm-text-0/15 bg-dm-surface-1/60 px-3 py-1 text-xs font-semibold text-dm-text-0 transition-all duration-150 ease-out hover:bg-dm-surface-2 hover:border-dm-text-0/30 active:scale-95 cursor-pointer shadow-sm touch-manipulation"
          :aria-expanded="menuDocsAbierto"
          aria-haspopup="menu"
          @click="alternarMenuDocs"
        >
          <span>📖</span>
          <span>Documentación</span>
        </button>

        <div
          v-if="menuDocsAbierto"
          data-test="menu-docs-panel"
          role="menu"
          class="absolute right-0 z-20 mt-1 w-56 overflow-hidden rounded-xl border border-dm-text-0/10 bg-dm-surface-0 shadow-lg backdrop-blur"
        >
          <button
            data-test="btn-abrir-sge-docs"
            type="button"
            role="menuitem"
            class="flex w-full items-center gap-2 px-3 py-2.5 text-left text-xs font-semibold text-dm-text-0 transition-colors hover:bg-dm-surface-2 cursor-pointer touch-manipulation"
            @click="abrirSgeDocs"
          >
            <span>📖</span>
            <span>Centro de Guías SGE</span>
          </button>
          <button
            data-test="btn-abrir-normativas"
            type="button"
            role="menuitem"
            class="flex w-full items-center gap-2 px-3 py-2.5 text-left text-xs font-semibold text-dm-text-0 transition-colors hover:bg-dm-surface-2 cursor-pointer touch-manipulation"
            @click="abrirNormativas"
          >
            <span>📚</span>
            <span>Criterios Normativos</span>
          </button>
        </div>
      </div>
    </div>

    <p
      v-if="dispositivos.error"
      role="alert"
      class="mb-4 rounded-xl border border-dm-danger/30 bg-dm-danger/10 px-4 py-3 text-sm text-dm-danger"
    >
      {{ dispositivos.error }}
    </p>

    <!-- Banner de Error en Telemetría con Reintento -->
    <div
      v-if="telemetria.error"
      data-test="banner-error-telemetria"
      role="alert"
      class="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-dm-danger/30 bg-dm-danger/10 px-4 py-3 text-sm text-dm-danger"
    >
      <div class="flex items-center gap-2">
        <span aria-hidden="true">⚠️</span>
        <span>{{ telemetria.error }}</span>
      </div>
      <button
        data-test="btn-reintentar-telemetria"
        type="button"
        class="inline-flex items-center gap-1.5 rounded-lg border border-dm-danger/40 bg-dm-danger/20 px-3 py-1 text-xs font-semibold text-dm-danger transition-all duration-150 ease-out hover:bg-dm-danger/30 active:scale-95 cursor-pointer touch-manipulation"
        @click="recargarTelemetria()"
      >
        <svg
          class="h-3.5 w-3.5"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          stroke-width="2"
          aria-hidden="true"
        >
          <path
            stroke-linecap="round"
            stroke-linejoin="round"
            d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
          />
        </svg>
        <span>Reintentar carga</span>
      </button>
    </div>

    <!-- Navegación Jerárquica de 4 Niveles Operativos (ANSI/ISA-101.01 §1) -->
    <div class="mb-3 sm:mb-4">
      <nav
        data-test="selector-nivel-isa-101"
        aria-label="Nivel de visualización operativa ISA-101"
        class="flex flex-wrap items-center gap-1.5 sm:gap-2 p-1 rounded-xl bg-dm-surface-0/60 border border-dm-text-0/10 text-xs sm:text-sm"
      >
        <span
          class="px-2 text-dm-text-muted font-mono font-medium hidden sm:inline"
          aria-hidden="true"
        >
          ISA-101:
        </span>
        <button
          type="button"
          data-test="tab-nivel-todos"
          role="tab"
          :aria-selected="nivelJerarquico === 'todos'"
          class="px-2.5 py-1.5 rounded-lg font-medium transition cursor-pointer min-h-[36px] flex items-center"
          :class="
            nivelJerarquico === 'todos'
              ? 'bg-dm-brand text-white shadow-sm font-semibold'
              : 'text-dm-text-muted hover:text-dm-text-0 hover:bg-dm-surface-1'
          "
          @click="seleccionarNivel('todos')"
        >
          Vista Integrada
        </button>
        <button
          type="button"
          data-test="tab-nivel-1"
          role="tab"
          :aria-selected="nivelJerarquico === 1"
          class="px-2.5 py-1.5 rounded-lg font-medium transition cursor-pointer min-h-[36px] flex items-center"
          :class="
            nivelJerarquico === 1
              ? 'bg-dm-brand text-white shadow-sm font-semibold'
              : 'text-dm-text-muted hover:text-dm-text-0 hover:bg-dm-surface-1'
          "
          @click="seleccionarNivel(1)"
        >
          Nivel 1: Panorama
        </button>
        <button
          type="button"
          data-test="tab-nivel-2"
          role="tab"
          :aria-selected="nivelJerarquico === 2"
          class="px-2.5 py-1.5 rounded-lg font-medium transition cursor-pointer min-h-[36px] flex items-center"
          :class="
            nivelJerarquico === 2
              ? 'bg-dm-brand text-white shadow-sm font-semibold'
              : 'text-dm-text-muted hover:text-dm-text-0 hover:bg-dm-surface-1'
          "
          @click="seleccionarNivel(2)"
        >
          Nivel 2: Supervisión
        </button>
        <button
          type="button"
          data-test="tab-nivel-3"
          role="tab"
          :aria-selected="nivelJerarquico === 3"
          class="px-2.5 py-1.5 rounded-lg font-medium transition cursor-pointer min-h-[36px] flex items-center"
          :class="
            nivelJerarquico === 3
              ? 'bg-dm-brand text-white shadow-sm font-semibold'
              : 'text-dm-text-muted hover:text-dm-text-0 hover:bg-dm-surface-1'
          "
          @click="seleccionarNivel(3)"
        >
          Nivel 3: Detalle
        </button>
        <button
          type="button"
          data-test="tab-nivel-4"
          role="tab"
          :aria-selected="nivelJerarquico === 4"
          class="px-2.5 py-1.5 rounded-lg font-medium transition cursor-pointer min-h-[36px] flex items-center"
          :class="
            nivelJerarquico === 4
              ? 'bg-dm-brand text-white shadow-sm font-semibold'
              : 'text-dm-text-muted hover:text-dm-text-0 hover:bg-dm-surface-1'
          "
          @click="seleccionarNivel(4)"
        >
          Nivel 4: Diagnóstico
        </button>
      </nav>
      <!-- Indicador de Nivel Activo y Propósito Operativo -->
      <div
        data-test="indicador-nivel-activo"
        class="mt-1.5 px-2 text-[11px] sm:text-xs text-dm-text-muted flex items-center gap-1.5"
      >
        <span class="font-semibold text-dm-text-0">{{ nivelesInfo[nivelJerarquico].titulo }}:</span>
        <span>{{ nivelesInfo[nivelJerarquico].descripcion }}</span>
      </div>
    </div>

    <!-- Bloques primarios: lo que se mira a diario -->
    <div class="grid grid-cols-1 gap-3 sm:gap-4 lg:grid-cols-3">
      <!-- 1. Selector de dispositivos -->
      <div
        v-show="esVisibleEnNivel([1, 2, 3, 4])"
        data-test="contenedor-device-selector"
        class="order-1 lg:order-1 lg:h-[520px] flex min-h-0 flex-col"
      >
        <div class="flex-1 min-h-0 overflow-hidden">
          <BaseCard>
            <SelectorJerarquicoDispositivo
              :dispositivos="dispositivos.catalogo"
              :seleccionado-id="nodoSeleccionadoId ? null : dispositivos.seleccionadoId"
              :nodo-seleccionado-id="nodoSeleccionadoId"
              :nodos="jerarquia.nodos"
              :cargando="jerarquia.cargando"
              :error="jerarquia.error"
              :sin-plantas-configuradas="jerarquia.sinPlantasConfiguradas"
              permite-nodo-agregado
              @seleccionar="seleccionarDispositivoDesdeSelector"
              @seleccionar-nodo="seleccionarNodo"
              @reintentar="recargarJerarquia"
            />
          </BaseCard>
        </div>
      </div>

      <!-- Modo nodo: telemetría agregada de un nodo unifilar (suma de dispositivos aguas abajo) -->
      <template v-if="nodoSeleccionadoId">
        <div
          v-show="esVisibleEnNivel([1, 2, 3])"
          data-test="contenedor-nodo-resumen"
          class="order-2 lg:order-2 lg:col-span-2 lg:h-[520px] flex min-h-0 flex-col"
        >
          <div class="flex-1 min-h-0 overflow-hidden">
            <LatestReadingCard
              modo="nodo"
              :nombre-nodo="nombreNodoSeleccionado"
              :resumen-nodo="resumenNodo"
              :cargando-nodo="cargandoNodo"
              :error-nodo="errorNodo"
              :instantanea="telemetria.ultima?.instantanea ?? null"
              :energia="telemetria.ultima?.energia ?? null"
              :fases-con-ti="dispositivos.seleccionado?.fases_con_ti ?? null"
            />
          </div>
        </div>
        <div
          v-show="esVisibleEnNivel([1, 2, 3])"
          data-test="contenedor-power-chart"
          class="order-3 lg:order-3 lg:col-span-3"
        >
          <BaseCard :titulo="tituloPotencia">
            <PowerChart
              :lecturas="lecturasNodo"
              :rango-horas="rangoPotencia"
              :hasta="hastaPotencia"
              :datos-desde="datosDesdeNodo"
              :potencia-referencia-w="potenciaReferenciaNodo"
              :umbral-punta-w="umbralPuntaNodo"
              :umbral-fuera-punta-w="umbralFueraPuntaNodo"
              :incluir-umbrales-en-escala="esAcometidaMTSeleccionada"
              :identificador="nodoSeleccionadoId ? `nodo_${nodoSeleccionadoId}` : null"
              sin-fases
              @cambiar-rango="alCambiarRangoPotencia"
              @desplazar-ventana="alDesplazarVentana"
              @volver-ahora="alVolverAhora"
            />
          </BaseCard>
        </div>

        <!-- 4. Control de Demanda Mensual Cuarto-Horaria (Punta vs. Fuera de Punta) -->
        <div
          v-if="tieneDemandaMensual"
          v-show="esVisibleEnNivel([1, 2])"
          data-test="contenedor-demanda-mensual"
          class="order-4 lg:order-4 lg:col-span-3"
        >
          <DemandaMensualCard
            :potencia-contratada-punta-kw="resumenNodo?.potencia_contratada_punta_kw"
            :potencia-contratada-fuera-punta-kw="resumenNodo?.potencia_contratada_fuera_punta_kw"
            :potencia-adquirida-punta-en-curso-kw="
              resumenNodo?.potencia_adquirida_punta_en_curso_kw
            "
            :potencia-adquirida-fuera-punta-en-curso-kw="
              resumenNodo?.potencia_adquirida_fuera_punta_en_curso_kw
            "
            :ultima-potencia-adquirida-punta-kw="resumenNodo?.ultima_potencia_adquirida_punta_kw"
            :ultima-potencia-adquirida-fuera-punta-kw="
              resumenNodo?.ultima_potencia_adquirida_fuera_punta_kw
            "
            :cargando="cargandoNodo"
          />
        </div>

        <!-- 5. Notificador Tuya de Potencia, detrás de VITE_FEATURE_TUYA_NOTIFICADOR (apagado por defecto, #97) -->
        <div
          v-if="tuyaHabilitado && estadoTuya"
          v-show="esVisibleEnNivel([1, 2])"
          data-test="contenedor-tuya-notificador"
          class="order-5 lg:order-5"
        >
          <TuyaNotificadorCard
            :estado="estadoTuya"
            :cargando="cargandoTuya"
            :error="errorTuya"
            @desconectar-carga="() => {}"
          />
        </div>
      </template>

      <!-- Modo dispositivo: telemetría de un único medidor (comportamiento histórico) -->
      <template v-else>
        <!-- 2. Última lectura instantánea (Ocupa 2 columnas en Desktop para mejor visibilidad) -->
        <div
          v-show="esVisibleEnNivel([1, 2, 3])"
          data-test="contenedor-latest-reading"
          class="order-2 lg:order-2 lg:col-span-2 lg:h-[520px] flex min-h-0 flex-col"
        >
          <div class="flex-1 min-h-0 overflow-hidden">
            <LatestReadingCard
              :instantanea="telemetria.ultima?.instantanea ?? null"
              :energia="telemetria.ultima?.energia ?? null"
              :fases-con-ti="dispositivos.seleccionado?.fases_con_ti ?? null"
            />
          </div>
        </div>

        <!-- 3. Gráfico de potencia activa (Ocupa las 3 columnas) -->
        <div
          v-show="esVisibleEnNivel([1, 3])"
          data-test="contenedor-power-chart"
          class="order-3 lg:order-3 lg:col-span-3"
        >
          <BaseCard :titulo="tituloPotencia">
            <PowerChart
              :lecturas="telemetria.instantaneasAgrupadas ?? []"
              :rango-horas="rangoPotencia"
              :cargando="telemetria.cargandoInstantaneas"
              :fases-con-ti="dispositivos.seleccionado?.fases_con_ti ?? null"
              :hasta="hastaPotencia"
              :datos-desde="telemetria.datosDesdeInstantaneas ?? null"
              :error="telemetria.errorInstantaneas"
              :potencia-referencia-w="telemetria.potenciaReferenciaInstantaneas"
              :identificador="
                dispositivos.seleccionado?.id ?? dispositivos.seleccionado?.nombre ?? null
              "
              @cambiar-rango="alCambiarRangoPotencia"
              @desplazar-ventana="alDesplazarVentana"
              @volver-ahora="alVolverAhora"
            />
          </BaseCard>
        </div>
      </template>
    </div>

    <!--
      Análisis avanzado: colapsado por defecto (voltímetros, energía, histograma, fasorial).
      No aplica en modo nodo: voltímetros/fasorial son por dispositivo trifásico individual,
      y energía/histograma todavía no tienen endpoint agregado por nodo.
    -->
    <div
      v-if="!nodoSeleccionadoId"
      v-show="esVisibleEnNivel([3, 4])"
      data-test="seccion-analisis-avanzado"
      class="mt-3 sm:mt-4 pb-8 sm:pb-2"
    >
      <button
        data-test="btn-toggle-analisis-avanzado"
        type="button"
        class="flex w-full items-center justify-between rounded-xl border border-dm-text-0/10 bg-dm-surface-0/80 px-4 py-3 text-left text-sm font-semibold text-dm-text-0 shadow-sm backdrop-blur transition hover:bg-dm-surface-1 cursor-pointer touch-manipulation"
        :aria-expanded="analisisAvanzadoAbierto"
        @click="analisisAvanzadoAbierto = !analisisAvanzadoAbierto"
      >
        <span>Análisis avanzado</span>
        <svg
          class="h-4 w-4 shrink-0 transition-transform duration-200"
          :class="analisisAvanzadoAbierto ? 'rotate-180' : ''"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          stroke-width="2"
          aria-hidden="true"
        >
          <path stroke-linecap="round" stroke-linejoin="round" d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      <div
        data-test="slot-analisis-avanzado"
        class="grid transition-[grid-template-rows,margin] duration-300 ease-out motion-reduce:transition-none"
        :class="analisisAvanzadoAbierto ? 'grid-rows-[1fr] mt-3 sm:mt-4' : 'grid-rows-[0fr]'"
      >
        <div class="overflow-hidden">
          <div class="grid grid-cols-1 gap-3 sm:gap-4 lg:grid-cols-3">
            <!-- 5. Voltímetros trifásicos -->
            <div data-test="contenedor-voltage-gauges" class="order-1">
              <VoltageGaugesCard
                :instantanea="telemetria.ultima?.instantanea ?? null"
                :fases-con-ti="dispositivos.seleccionado?.fases_con_ti ?? undefined"
              />
            </div>
            <!-- 5b. Distorsión armónica por fase (THD_V contra límite; THD_I solo si es fiable) -->
            <div data-test="contenedor-distorsion-armonica" class="order-1">
              <DistorsionArmonicaCard
                :instantanea="telemetria.ultima?.instantanea ?? null"
                :fases-con-ti="dispositivos.seleccionado?.fases_con_ti ?? undefined"
              />
            </div>

            <!-- 6. Gráfico de energía -->
            <div data-test="contenedor-energy-chart" class="order-2 lg:col-span-3">
              <BaseCard :titulo="tituloEnergia">
                <EnergyChart
                  :energias="telemetria.energiasAgregadas"
                  :rango="rangoEnergia"
                  @cambiar-rango="alCambiarRangoEnergia"
                />
              </BaseCard>
            </div>

            <!-- 7. Histograma de distribución de consumo -->
            <div data-test="contenedor-power-histogram" class="order-3 lg:col-span-3">
              <BaseCard titulo="Distribución de consumo (potencia activa, últimos 7 días)">
                <PowerHistogramChart :lecturas="telemetria.instantaneasHistograma" />
              </BaseCard>
            </div>

            <!-- 8. Diagnóstico Fasorial y Rotación de Fases: no aplica en medidor monofásico (D-16) -->
            <div
              v-if="esMonofasico"
              data-test="nota-instalacion-monofasica"
              class="order-4 flex items-center justify-center gap-2 rounded-xl border border-dm-text-0/10 bg-dm-surface-1/40 px-4 py-3 text-sm text-dm-text-muted lg:col-span-3"
            >
              <span aria-hidden="true">🏠</span>
              <span
                >Instalación monofásica: la rotación de fases y el desbalance trifásico no aplican
                con un único conductor instalado.</span
              >
            </div>
            <div
              v-else-if="telemetria.diagnosticoFasorial"
              data-test="contenedor-diagnostico-fasorial"
              class="order-4 lg:col-span-3"
            >
              <DiagramaFasorial :diagnostico="telemetria.diagnosticoFasorial" />
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Modales de Documentación SGE y Normativas Electrotécnicas -->
    <SgeDocumentationModal :abierto="mostrarSgeDocs" @cerrar="mostrarSgeDocs = false" />
    <NormativeCriteriaModal :abierto="mostrarNormativas" @cerrar="mostrarNormativas = false" />
  </div>
</template>
