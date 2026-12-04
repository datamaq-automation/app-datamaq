<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'

import SelectorJerarquicoDispositivo from '@/features/telemetria/components/SelectorJerarquicoDispositivo.vue'
import LatestReadingCard from '@/features/telemetria/components/LatestReadingCard.vue'
import NormativeCriteriaModal from '@/features/telemetria/components/NormativeCriteriaModal.vue'
import SgeDocumentationModal from '@/features/telemetria/components/SgeDocumentationModal.vue'
import PowerChart from '@/features/telemetria/components/PowerChart.vue'
import DemandaMensualCard from '@/features/telemetria/components/DemandaMensualCard.vue'
import BannerEstadoEnlace from '@/features/telemetria/components/BannerEstadoEnlace.vue'
import DashboardAnalisisAvanzado from '@/features/telemetria/components/DashboardAnalisisAvanzado.vue'
import DashboardCabeceraEstado from '@/features/telemetria/components/DashboardCabeceraEstado.vue'
import DashboardSelectorNivelIsa101 from '@/features/telemetria/components/DashboardSelectorNivelIsa101.vue'
import TuyaNotificadorCard from '@/features/telemetria/components/TuyaNotificadorCard.vue'
import { useSeleccionTelemetria } from '@/features/telemetria/composables/useSeleccionTelemetria'
import { useVentanaTemporalUrl } from '@/features/telemetria/composables/useVentanaTemporalUrl'
import { useTelemetriaNodo } from '@/features/telemetria/composables/useTelemetriaNodo'
import { useTelemetryDashboard } from '@/features/telemetria/composables/useTelemetryDashboard'
import { useTuyaNotificador } from '@/features/telemetria/composables/useTuyaNotificador'
import { useDashboardReconciliacion } from '@/features/telemetria/composables/useDashboardReconciliacion'
import {
  esVisibleEnNivelHmi,
  formatearTituloPotencia,
  type NivelHmiIsa101,
} from '@/features/telemetria/dominio/dashboardNiveles'
import { esInstalacionMonofasica } from '@/features/telemetria/dominio/configuracionFases'
import {
  desplazarVentana,
  type DireccionDesplazamiento,
} from '@/features/telemetria/dominio/navegacionTemporal'
import { useJerarquiaDispositivosStore } from '@/features/telemetria/stores/jerarquiaDispositivos'
import { tituloEnergia as calcularTituloEnergia } from '@/features/telemetria/dominio/tituloEnergia'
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

function seleccionarDispositivoDesdeSelector(id: string): void {
  seleccionarDispositivoEnUrl(id)
}

useDashboardReconciliacion({
  plantaIdReal,
  dispositivoSeleccionadoId,
  nodoSeleccionadoId,
  dispositivosCatalogo: () => dispositivos.catalogo,
  dispositivosPlantaCatalogo: () => dispositivos.plantaCatalogo,
  dispositivoStoreSeleccionadoId: () => dispositivos.seleccionadoId,
  jerarquiaNodos: () => jerarquia.nodos,
  jerarquiaPlantaId: () => jerarquia.plantaId,
  resumenDispositivosIds: () => resumenNodo.value?.dispositivos_ids,
  seleccionarDispositivo,
  seleccionarDispositivoEnUrl,
  seleccionarNodo,
})

const mostrarNormativas = ref(false)
const mostrarSgeDocs = ref(false)
const analisisAvanzadoAbierto = ref(false)

export type { NivelHmiIsa101 }

const nivelJerarquico = ref<NivelHmiIsa101>('todos')

function seleccionarNivel(nivel: NivelHmiIsa101): void {
  nivelJerarquico.value = nivel
  if (nivel === 4) {
    analisisAvanzadoAbierto.value = true
  }
}

function esVisibleEnNivel(nivelesPermitidos: NivelHmiIsa101[]): boolean {
  return esVisibleEnNivelHmi(nivelJerarquico.value, nivelesPermitidos)
}

function abrirSgeDocs(): void {
  mostrarSgeDocs.value = true
}

function abrirNormativas(): void {
  mostrarNormativas.value = true
}

const tituloPotencia = computed(() =>
  formatearTituloPotencia(hastaPotencia.value, rangoPotencia.value),
)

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

    <DashboardCabeceraEstado
      :conectado="telemetria.conectado"
      :conectando="telemetria.conectando"
      :desconectado="telemetria.desconectado"
      :error-dispositivos="dispositivos.error"
      :error-telemetria="telemetria.error"
      @reconectar="reconectar"
      @reintentar-telemetria="recargarTelemetria"
      @abrir-sge-docs="abrirSgeDocs"
      @abrir-normativas="abrirNormativas"
    />

    <DashboardSelectorNivelIsa101
      :nivel-jerarquico="nivelJerarquico"
      @seleccionar="seleccionarNivel"
    />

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

    <DashboardAnalisisAvanzado
      v-if="!nodoSeleccionadoId"
      v-show="esVisibleEnNivel([3, 4])"
      :abierto="analisisAvanzadoAbierto"
      :instantanea="telemetria.ultima?.instantanea ?? null"
      :fases-con-ti="dispositivos.seleccionado?.fases_con_ti"
      :titulo-energia="tituloEnergia"
      :energias-agregadas="telemetria.energiasAgregadas"
      :rango-energia="rangoEnergia"
      :instantaneas-histograma="telemetria.instantaneasHistograma"
      :es-monofasico="esMonofasico"
      :diagnostico-fasorial="telemetria.diagnosticoFasorial"
      @toggle="analisisAvanzadoAbierto = !analisisAvanzadoAbierto"
      @cambiar-rango-energia="alCambiarRangoEnergia"
    />

    <!-- Modales de Documentación SGE y Normativas Electrotécnicas -->
    <SgeDocumentationModal :abierto="mostrarSgeDocs" @cerrar="mostrarSgeDocs = false" />
    <NormativeCriteriaModal :abierto="mostrarNormativas" @cerrar="mostrarNormativas = false" />
  </div>
</template>
