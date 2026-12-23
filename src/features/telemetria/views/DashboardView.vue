<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'

import SelectorJerarquicoDispositivo from '@/features/telemetria/components/SelectorJerarquicoDispositivo.vue'
import NormativeCriteriaModal from '@/features/telemetria/components/NormativeCriteriaModal.vue'
import SgeDocumentationModal from '@/features/telemetria/components/SgeDocumentationModal.vue'
import BannerEstadoEnlace from '@/features/telemetria/components/BannerEstadoEnlace.vue'
import DashboardAnalisisAvanzado from '@/features/telemetria/components/DashboardAnalisisAvanzado.vue'
import DashboardCabeceraEstado from '@/features/telemetria/components/DashboardCabeceraEstado.vue'
import DashboardModoDispositivo from '@/features/telemetria/components/DashboardModoDispositivo.vue'
import DashboardModoNodo from '@/features/telemetria/components/DashboardModoNodo.vue'
import DashboardSelectorNivelIsa101 from '@/features/telemetria/components/DashboardSelectorNivelIsa101.vue'
import { useSeleccionTelemetria } from '@/features/telemetria/composables/useSeleccionTelemetria'
import { useVentanaTemporalUrl } from '@/features/telemetria/composables/useVentanaTemporalUrl'
import { useTelemetriaNodo } from '@/features/telemetria/composables/useTelemetriaNodo'
import { useTelemetryDashboard } from '@/features/telemetria/composables/useTelemetryDashboard'
import { useTuyaNotificador } from '@/features/telemetria/composables/useTuyaNotificador'
import { useDashboardReconciliacion } from '@/features/telemetria/composables/useDashboardReconciliacion'
import { useDashboardVentana } from '@/features/telemetria/composables/useDashboardVentana'
import {
  calcularUmbralWatts,
  esNodoAcometidaMT,
  esVisibleEnNivelHmi,
  tieneDemandaMensualNodo,
  type NivelHmiIsa101,
} from '@/features/telemetria/dominio/dashboardNiveles'
import { esInstalacionMonofasica } from '@/features/telemetria/dominio/configuracionFases'
import { useJerarquiaDispositivosStore } from '@/features/telemetria/stores/jerarquiaDispositivos'
import BaseCard from '@/shared/ui/BaseCard.vue'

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

const {
  rangoEnergia,
  tituloPotencia,
  tituloEnergia,
  recargarPotenciaDispositivo,
  alCambiarRangoPotencia,
  alDesplazarVentana,
  alVolverAhora,
  alCambiarRangoEnergia,
} = useDashboardVentana({
  rangoPotencia,
  hastaPotencia,
  dispositivoSeleccionadoId: () => dispositivos.seleccionadoId,
  energiasAgregadas: () => telemetria.energiasAgregadas,
  datosDesdeEnergias: () => telemetria.datosDesdeEnergias,
  cargarInstantaneas: (id, horas, silencioso, hasta) =>
    telemetria.cargarInstantaneas(id, horas, silencioso, hasta),
  cargarEnergiasAgregadas: (id, granularidad, dias) =>
    telemetria.cargarEnergiasAgregadas(id, granularidad, dias),
})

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

const umbralPuntaNodo = computed(() =>
  calcularUmbralWatts(resumenNodo.value?.potencia_contratada_punta_kw),
)
const umbralFueraPuntaNodo = computed(() =>
  calcularUmbralWatts(resumenNodo.value?.potencia_contratada_fuera_punta_kw),
)
const esAcometidaMTSeleccionada = computed(() =>
  esNodoAcometidaMT(jerarquia.nodos, nodoSeleccionadoId.value),
)
const tieneDemandaMensual = computed(() => tieneDemandaMensualNodo(resumenNodo.value))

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

const estadoConexion = computed(() => {
  if (telemetria.conectado) return 'conectado'
  return telemetria.conectando ? 'conectando' : 'desconectado'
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

// Medidor monofásico (domiciliario, D-16): la rotación de fases R-S-T y el desbalance
// trifásico no aplican con un único conductor con TI instalado.
const esMonofasico = computed(() =>
  esInstalacionMonofasica(dispositivos.seleccionado?.fases_con_ti),
)
</script>

<template>
  <div class="p-3 sm:p-4">
    <h1 class="mb-3 text-lg font-semibold text-dm-text-0 sm:text-xl">Dashboard</h1>
    <!-- Monitor de Enlace Accesible No Intrusivo (ISO 9241-210 & 220) -->
    <BannerEstadoEnlace
      v-if="telemetria.desconectado || telemetria.conectando"
      class="mb-3"
      :estado="estadoConexion"
      :mostrar-boton-reconectar="false"
    />

    <DashboardCabeceraEstado
      :conectado="telemetria.conectado"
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
        class="order-1 lg:order-1 lg:min-h-[520px] flex min-h-0 flex-col"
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
      <DashboardModoNodo
        v-if="nodoSeleccionadoId"
        :mostrar-resumen-y-chart="esVisibleEnNivel([1, 2, 3])"
        :mostrar-demanda-y-tuya="esVisibleEnNivel([1, 2])"
        :nodo-seleccionado-id="nodoSeleccionadoId"
        :nombre-nodo="nombreNodoSeleccionado"
        :resumen-nodo="resumenNodo"
        :cargando-nodo="cargandoNodo"
        :error-nodo="errorNodo"
        :instantanea="telemetria.ultima?.instantanea ?? null"
        :energia="telemetria.ultima?.energia ?? null"
        :fases-con-ti="dispositivos.seleccionado?.fases_con_ti ?? null"
        :titulo-potencia="tituloPotencia"
        :lecturas-nodo="lecturasNodo"
        :rango-potencia="rangoPotencia"
        :hasta-potencia="hastaPotencia"
        :datos-desde-nodo="datosDesdeNodo"
        :potencia-referencia-nodo="potenciaReferenciaNodo"
        :umbral-punta-nodo="umbralPuntaNodo"
        :umbral-fuera-punta-nodo="umbralFueraPuntaNodo"
        :es-acometida-m-t="esAcometidaMTSeleccionada"
        :tiene-demanda-mensual="tieneDemandaMensual"
        :tuya-habilitado="tuyaHabilitado"
        :estado-tuya="estadoTuya"
        :cargando-tuya="cargandoTuya"
        :error-tuya="errorTuya"
        @cambiar-rango="alCambiarRangoPotencia"
        @desplazar-ventana="alDesplazarVentana"
        @volver-ahora="alVolverAhora"
      />

      <!-- Modo dispositivo: telemetría de un único medidor (comportamiento histórico) -->
      <DashboardModoDispositivo
        v-else
        :mostrar-reading="esVisibleEnNivel([1, 2, 3])"
        :mostrar-chart="esVisibleEnNivel([1, 3])"
        :instantanea="telemetria.ultima?.instantanea ?? null"
        :energia="telemetria.ultima?.energia ?? null"
        :fases-con-ti="dispositivos.seleccionado?.fases_con_ti ?? null"
        :titulo-potencia="tituloPotencia"
        :lecturas="telemetria.instantaneasAgrupadas ?? []"
        :rango-potencia="rangoPotencia"
        :cargando-instantaneas="telemetria.cargandoInstantaneas"
        :hasta-potencia="hastaPotencia"
        :datos-desde-instantaneas="telemetria.datosDesdeInstantaneas ?? null"
        :error-instantaneas="telemetria.errorInstantaneas"
        :potencia-referencia-instantaneas="telemetria.potenciaReferenciaInstantaneas"
        :identificador="dispositivos.seleccionado?.id ?? dispositivos.seleccionado?.nombre ?? null"
        :estado-conexion="estadoConexion"
        @cambiar-rango="alCambiarRangoPotencia"
        @desplazar-ventana="alDesplazarVentana"
        @volver-ahora="alVolverAhora"
      />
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
