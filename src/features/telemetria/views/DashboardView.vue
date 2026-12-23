<script setup lang="ts">
import { computed, onMounted, watch } from 'vue'

import AlarmasActivas from '@/features/telemetria/components/AlarmasActivas.vue'
import SelectorTopologiaCompacto from '@/features/telemetria/components/SelectorTopologiaCompacto.vue'
import DashboardAnalisisAvanzado from '@/features/telemetria/components/DashboardAnalisisAvanzado.vue'
import DashboardCabeceraEstado from '@/features/telemetria/components/DashboardCabeceraEstado.vue'
import DashboardModoDispositivo from '@/features/telemetria/components/DashboardModoDispositivo.vue'
import DashboardModoNodo from '@/features/telemetria/components/DashboardModoNodo.vue'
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
  tieneDemandaMensualNodo,
} from '@/features/telemetria/dominio/dashboardNiveles'
import { esInstalacionMonofasica } from '@/features/telemetria/dominio/configuracionFases'
import { useJerarquiaDispositivosStore } from '@/features/telemetria/stores/jerarquiaDispositivos'
import { usePlegadoRecordado } from '@/shared/composables/usePlegadoRecordado'
import { useEdadLectura } from '@/shared/composables/useEdadLectura'
import { EDAD_SIN_DATOS_NUEVOS_MS } from '@/shared/config/constants'

const props = withDefaults(
  defineProps<{
    titulo?: string
    /** Si el detalle por fase arranca abierto. `null`: abierto en un equipo, cerrado en la planta. */
    detalleAbierto?: boolean | null
    /** Sin selección en la URL, abre el primer equipo en vez del total de la planta. */
    inicioEnEquipo?: boolean
    /** Resumen de planta: la demanda va primero y el gráfico de potencia, plegado. */
    resumen?: boolean
    /** El rol puede hacer cambios; acá, resolver alarmas desde el teléfono. */
    puedeEscribir?: boolean
  }>(),
  {
    titulo: 'Dashboard',
    detalleAbierto: null,
    inicioEnEquipo: false,
    resumen: false,
    puedeEscribir: false,
  },
)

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
// al dispositivo puntual, elegido desde el mismo SelectorTopologiaCompacto ("Σ Total").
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
  inicioEnEquipo: () => props.inicioEnEquipo,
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

// Un nodo con un solo medidor muestra la lectura de ese medidor (ver LatestReadingCard).
const registradoEn = computed(() => {
  const resumen = nodoSeleccionadoId.value ? resumenNodo.value : null
  if (resumen && resumen.dispositivos_ids.length !== 1) return resumen.registrado_en ?? null
  return telemetria.ultima?.instantanea?.registrado_en ?? null
})
/** Con el estado general ya en «Sin datos nuevos», el gráfico no lo repite. */
const { obsoleto: sinDatosNuevos } = useEdadLectura(registradoEn, EDAD_SIN_DATOS_NUEVOS_MS)
/** Con el enlace caído la demora puede ser de la conexión, no del equipo. */
const asistencia = computed(() => {
  if (!sinDatosNuevos.value || estadoConexion.value !== 'conectado') return null
  const equipo = nodoSeleccionadoId.value ? undefined : dispositivos.seleccionadoId
  return {
    name: 'asistencia',
    query: {
      motivo: 'sin_datos',
      ...(equipo ? { dispositivo: equipo } : { planta: plantaIdReal.value }),
    },
  }
})
const analisisAvanzadoAbierto = usePlegadoRecordado('analisis-avanzado', false)

// Medidor monofásico (domiciliario, D-16): la rotación de fases R-S-T y el desbalance
// trifásico no aplican con un único conductor con TI instalado.
const esMonofasico = computed(() =>
  esInstalacionMonofasica(dispositivos.seleccionado?.fases_con_ti),
)
</script>

<template>
  <div class="p-3 sm:p-4">
    <DashboardCabeceraEstado
      :titulo="titulo"
      :estado="estadoConexion"
      :registrado-en="registradoEn"
      :error-dispositivos="dispositivos.error"
      :error-telemetria="telemetria.error"
      :asistencia="asistencia"
      @reconectar="reconectar"
      @reintentar-telemetria="recargarTelemetria"
    />

    <SelectorTopologiaCompacto
      class="mb-3 sm:mb-4"
      data-test="contenedor-device-selector"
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

    <AlarmasActivas
      :dispositivos-ids="dispositivos.catalogo.map((d) => d.id)"
      :puede-resolver="puedeEscribir"
    />

    <slot name="destacado" />

    <!-- Bloques primarios: lo que se mira a diario -->
    <div class="flex flex-col gap-3 sm:gap-4">
      <!-- Modo nodo: telemetría agregada de un nodo unifilar (suma de dispositivos aguas abajo) -->
      <DashboardModoNodo
        v-if="nodoSeleccionadoId"
        :detalle-abierto="detalleAbierto"
        :resumen="resumen"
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
        :avisar-sin-datos="!sinDatosNuevos && estadoConexion === 'conectado'"
        @cambiar-rango="alCambiarRangoPotencia"
        @desplazar-ventana="alDesplazarVentana"
        @volver-ahora="alVolverAhora"
      />

      <!-- Modo dispositivo: telemetría de un único medidor (comportamiento histórico) -->
      <DashboardModoDispositivo
        v-else
        :detalle-abierto="detalleAbierto"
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
        :avisar-sin-datos="!sinDatosNuevos && estadoConexion === 'conectado'"
        @cambiar-rango="alCambiarRangoPotencia"
        @desplazar-ventana="alDesplazarVentana"
        @volver-ahora="alVolverAhora"
      />
    </div>

    <DashboardAnalisisAvanzado
      v-if="!nodoSeleccionadoId"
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

    <slot name="pie" />
  </div>
</template>
