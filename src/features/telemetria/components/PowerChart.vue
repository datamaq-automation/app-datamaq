<script setup lang="ts">
import { computed, ref, watch } from 'vue'

import type { LecturaConOrigen } from '@/features/telemetria/stores/telemetria'
import {
  esInstalacionMonofasica,
  tieneTiInstalado,
} from '@/features/telemetria/dominio/configuracionFases'
import {
  calcularMarcasXPotencia,
  calcularValorMaximoPotencia,
  formatearTooltipFechaPotencia,
} from '@/features/telemetria/dominio/powerChartCalculos'
import { nivelesLinealesY } from '@/shared/charts/escalas'
import { crearLayoutGrafico } from '@/shared/charts/layout'
import { usePowerChartInteraccion } from '@/features/telemetria/composables/usePowerChartInteraccion'
import EjeX from '@/shared/ui/charts/EjeX.vue'
import GrillaEjeY from '@/shared/ui/charts/GrillaEjeY.vue'
import MensajeSinDatos from '@/shared/ui/charts/MensajeSinDatos.vue'
import MiraHoverPotencia from '@/features/telemetria/components/MiraHoverPotencia.vue'
import PowerChartBarraInferior from '@/features/telemetria/components/PowerChartBarraInferior.vue'
import PowerChartLeyenda from '@/features/telemetria/components/PowerChartLeyenda.vue'
import PowerChartMarcadores from '@/features/telemetria/components/PowerChartMarcadores.vue'
import PowerChartSeriesSvg from '@/features/telemetria/components/PowerChartSeriesSvg.vue'
import PowerChartTooltip from '@/features/telemetria/components/PowerChartTooltip.vue'
import PowerChartUmbrales from '@/features/telemetria/components/PowerChartUmbrales.vue'
import type { DireccionDesplazamiento } from '@/features/telemetria/dominio/navegacionTemporal'
import { useEdadLectura } from '@/shared/composables/useEdadLectura'
import { EDAD_GRAFICO_SIN_DATOS_NUEVOS_MS } from '@/shared/config/constants'
import { formatearPotencia } from '@/shared/utils/format'
import { exportarTelemetriaCsv } from '@/shared/utils/csvExporter'
import { logDebug } from '@/shared/utils/logger'

const props = withDefaults(
  defineProps<{
    lecturas: LecturaConOrigen[]
    rangoHoras?: number
    cargando?: boolean
    estadoConexion?: 'conectado' | 'conectando' | 'desconectado'
    obsoleto?: boolean
    /** Error de la última petición de instantáneas: se muestra en lugar de "Sin datos" (#175). */
    error?: string | null
    fasesConTi?: string | null
    /**
     * Telemetría agregada de un nodo unifilar (suma de varios dispositivos): no tiene desglose
     * por fase R/S/T con el mismo sentido que un medidor trifásico individual, así que se ocultan
     * los selectores de fase por completo, sin importar `fasesConTi`.
     */
    sinFases?: boolean
    /** Extremo derecho de la ventana: `null` = en vivo; un `Date` = modo histórico. */
    hasta?: Date | null
    /** Corte de retención informado por el backend (`X-Datos-Desde`); `null` = sin corte. */
    datosDesde?: Date | null
    /** Techo de referencia del eje Y (`X-Potencia-Referencia-W`, W); `null` = escalar a la ventana. */
    potenciaReferenciaW?: number | null
    /** Potencia contratada en horario de punta (18 a 23h) en Watts; `null` = sin umbral de punta. */
    umbralPuntaW?: number | null
    /** Potencia contratada en horario fuera de punta en Watts; `null` = sin umbral fuera de punta. */
    umbralFueraPuntaW?: number | null
    /** Solo en la acometida MT: la contratada entra en el techo del eje Y (enmienda D1, #32). */
    incluirUmbralesEnEscala?: boolean
    /** Identificador del dispositivo o nodo (se utiliza para el nombre del archivo CSV exportado). */
    identificador?: string | null
  }>(),
  {
    rangoHoras: 24,
    cargando: false,
    estadoConexion: 'conectado',
    obsoleto: false,
    error: null,
    fasesConTi: 'R,S,T',
    sinFases: false,
    hasta: null,
    datosDesde: null,
    potenciaReferenciaW: null,
    umbralPuntaW: null,
    umbralFueraPuntaW: null,
    incluirUmbralesEnEscala: false,
    identificador: null,
  },
)

const emit = defineEmits<{
  (e: 'cambiarRango', horas: number): void
  (e: 'update:rangoHoras', horas: number): void
  (e: 'desplazarVentana', direccion: DireccionDesplazamiento): void
  (e: 'volverAhora'): void
}>()

const rangoActivo = ref(props.rangoHoras)

watch(
  () => props.rangoHoras,
  (nuevo) => {
    rangoActivo.value = nuevo
    restablecerZoom()
  },
)

// Desplazar la ventana (◀ ▶ "Ahora") cambia el dominio: el zoom previo ya no aplica.
watch(
  () => props.hasta?.getTime(),
  () => {
    restablecerZoom()
  },
)

watch(
  () => props.lecturas.length,
  (nuevoLen, anteriorLen) => {
    if (nuevoLen !== anteriorLen) {
      logDebug('power_chart:lecturas_actualizadas', {
        cantidad: nuevoLen,
        anterior: anteriorLen,
        rango: props.rangoHoras,
        cargando: props.cargando,
      })
    }
  },
)

watch(
  () => props.cargando,
  (cargando) => {
    if (!cargando && props.lecturas.length > 0) {
      logDebug('power_chart:carga_completada', {
        cantidad: props.lecturas.length,
        rango: props.rangoHoras,
      })
    }
  },
)

function seleccionarRango(horas: number): void {
  if (horas !== rangoActivo.value) {
    restablecerZoom()
    logDebug('power_chart:rango_cambiado', {
      anterior: rangoActivo.value,
      nuevo: horas,
    })
    rangoActivo.value = horas
    emit('update:rangoHoras', horas)
    emit('cambiarRango', horas)
  }
}

const layout = crearLayoutGrafico({
  ancho: 600,
  alto: 260,
  paddingTop: 20,
  paddingBottom: 35,
  paddingLeft: 55,
  paddingRight: 20,
})

const ANCHO = layout.ancho
const ALTO = layout.alto
const PADDING_TOP = layout.paddingTop
const PADDING_LEFT = layout.paddingLeft
const PADDING_RIGHT = layout.paddingRight
const PLOT_HEIGHT = layout.plotHeight

// Control de visibilidad de series en leyenda (Por defecto SOLO Total Trifásico activo)
const verTotal = ref(true)
const verFaseR = ref(false)
const verFaseS = ref(false)
const verFaseT = ref(false)

const {
  rectanguloSeleccion,
  rangoZoom,
  restablecerZoom,
  dominioTemporal,
  escalarX,
  lecturasVisibles,
  alPresionarMouse,
  alMoverMouse,
  alSoltarMouse,
  alIniciarTouch,
  alMoverTouch,
  alFinalizarTouch,
  alSalirMouse,
  lecturaActiva,
  posicionHoverX,
} = usePowerChartInteraccion({
  lecturas: () => props.lecturas,
  hasta: () => props.hasta,
  rangoActivo,
  layout,
})

const tieneFaseR = computed(() => !props.sinFases && tieneTiInstalado(props.fasesConTi, 'R'))
const tieneFaseS = computed(() => !props.sinFases && tieneTiInstalado(props.fasesConTi, 'S'))
const tieneFaseT = computed(() => !props.sinFases && tieneTiInstalado(props.fasesConTi, 'T'))

// Medidor monofásico (domiciliario): un único conductor con TI instalado. La potencia total
// y la de Fase R son la misma magnitud, así que se muestra un único botón ("Potencia Total")
// en lugar de duplicar "Total Trifásico" y "Fase R" en la leyenda. Un nodo agregado (sinFases)
// tampoco tiene fases propias: mismo tratamiento visual, aunque el motivo sea otro.
const esMonofasico = computed(() => props.sinFases || esInstalacionMonofasica(props.fasesConTi))

const tieneDatos = computed(() => lecturasVisibles.value.length > 0)

// Primer índice (sobre la lista visible ya ordenada por tiempo) cuyo origen es 'vivo' (WebSocket).
const indiceInicioVivo = computed(() =>
  lecturasVisibles.value.findIndex((l) => l.origen === 'vivo'),
)
// En modo histórico no hay tramo en vivo: la ventana es un período del pasado (D5).
const hayTramoVivo = computed(() => props.hasta === null && indiceInicioVivo.value !== -1)

// Techo del eje Y. Con referencia del backend la escala queda fija entre ventanas y no depende de
// las series encendidas: el total siempre cuenta y las fases visibles solo pueden subir el techo
// (una fase supera al total si otra exporta), así la curva nunca se recorta.
const valorMaximo = computed(() =>
  calcularValorMaximoPotencia({
    lecturasVisibles: lecturasVisibles.value,
    potenciaReferenciaW: props.potenciaReferenciaW,
    incluirUmbralesEnEscala: props.incluirUmbralesEnEscala,
    umbralPuntaW: props.umbralPuntaW,
    umbralFueraPuntaW: props.umbralFueraPuntaW,
    verTotal: verTotal.value,
    verFaseR: verFaseR.value,
    verFaseS: verFaseS.value,
    verFaseT: verFaseT.value,
  }),
)

// Niveles del eje Y (4 líneas de grilla horizontal estilo Google Charts)
const nivelesY = computed(() => nivelesLinealesY(valorMaximo.value, layout, formatearPotencia))

// Marcas temporales del eje X: 5 puntos equiespaciados en el DOMINIO TEMPORAL.
const marcasX = computed(() => {
  const { tMin, tMax } = dominioTemporal.value
  return calcularMarcasXPotencia(lecturasVisibles.value, tMin, tMax, escalarX)
})

const formatearTooltipFecha = formatearTooltipFechaPotencia

function calcularY(valor: number | null): number {
  const v = valor ?? 0
  return PADDING_TOP + PLOT_HEIGHT - (v / valorMaximo.value) * PLOT_HEIGHT
}

// Líneas de referencia para Potencia Contratada (Punta y Fuera de Punta)
const hayUmbrales = computed(
  () =>
    (props.umbralPuntaW != null && props.umbralPuntaW > 0) ||
    (props.umbralFueraPuntaW != null && props.umbralFueraPuntaW > 0),
)

// Posición del punto pulsante "en vivo": siempre el último punto de la lista ordenada,
// mostrado sólo cuando hay al menos un punto de origen 'vivo'.
const ultimaLectura = computed(
  () => lecturasVisibles.value[lecturasVisibles.value.length - 1] ?? null,
)
const posicionVivoX = computed(() =>
  ultimaLectura.value ? escalarX(new Date(ultimaLectura.value.registrado_en).getTime()) : 0,
)

// Aviso en vivo (#175): con la ventana anclada a "ahora", si la última lectura es vieja el gráfico
// dice "últimas 24 h" sin datos recientes. Solo aplica en modo en vivo (hasta === null).
const { edadTexto: edadUltimaLectura, obsoleto: sinDatosNuevos } = useEdadLectura(
  () => (props.hasta === null ? (ultimaLectura.value?.registrado_en ?? null) : null),
  EDAD_GRAFICO_SIN_DATOS_NUEVOS_MS,
)
const avisoSinDatosNuevos = computed(
  () => props.hasta === null && tieneDatos.value && sinDatosNuevos.value,
)

// Con error de carga, el gráfico no dice "Sin datos" como si la respuesta hubiera venido vacía.
const textoSinDatos = computed(() =>
  props.error ? 'No se pudieron cargar los datos' : 'Sin datos',
)

function alExportarCsv(): void {
  if (!tieneDatos.value || lecturasVisibles.value.length === 0) return
  exportarTelemetriaCsv(lecturasVisibles.value, {
    identificador: props.identificador,
  })
}
</script>

<template>
  <div class="flex flex-col gap-2">
    <!-- Leyenda interactiva superior estilo Google Charts (Total activo por defecto, fases on-demand) -->
    <PowerChartLeyenda
      v-if="tieneDatos"
      v-model:ver-total="verTotal"
      v-model:ver-fase-r="verFaseR"
      v-model:ver-fase-s="verFaseS"
      v-model:ver-fase-t="verFaseT"
      :hay-tramo-vivo="hayTramoVivo"
      :hay-umbrales="hayUmbrales"
      :es-monofasico="esMonofasico"
      :tiene-fase-r="tieneFaseR"
      :tiene-fase-s="tieneFaseS"
      :tiene-fase-t="tieneFaseT"
    />

    <!-- Aviso: modo en vivo sin lecturas nuevas desde hace más de EDAD_GRAFICO_SIN_DATOS_NUEVOS_MS -->
    <p
      v-if="avisoSinDatosNuevos"
      data-test="aviso-sin-datos-nuevos"
      role="status"
      class="rounded-lg border border-dm-warning/40 bg-dm-warning/10 px-2 py-1 text-xs text-dm-warning"
    >
      Sin datos nuevos: la última lectura es {{ edadUltimaLectura }}. El gráfico no está recibiendo
      datos en vivo.
    </p>

    <!-- Contenedor del Gráfico de Líneas -->
    <div
      data-test="area-grafico"
      class="relative h-64 sm:h-72 md:h-80 lg:h-96 xl:max-w-6xl xl:mx-auto w-full transition-opacity duration-200"
      :class="{ 'opacity-50 pointer-events-none': props.cargando }"
    >
      <svg
        :viewBox="`0 0 ${ANCHO} ${ALTO}`"
        preserveAspectRatio="none"
        class="h-full w-full select-none touch-pan-y"
        role="img"
        aria-label="Gráfico interactivo de potencia trifásica"
        @mousedown="alPresionarMouse"
        @mousemove="alMoverMouse"
        @mouseup="alSoltarMouse"
        @mouseleave="alSalirMouse"
        @touchstart.passive="alIniciarTouch"
        @touchmove.passive="alMoverTouch"
        @touchend="alFinalizarTouch"
      >
        <!-- Grilla cartesiana horizontal y etiquetas del eje Y -->
        <!-- Grilla cartesiana horizontal y etiquetas del eje Y -->
        <GrillaEjeY
          :niveles="nivelesY"
          :padding-left="PADDING_LEFT"
          :ancho-grafico="ANCHO"
          :padding-right="PADDING_RIGHT"
        />

        <!-- Eje X y marcas de tiempo -->
        <EjeX
          :marcas="marcasX"
          :padding-left="PADDING_LEFT"
          :padding-right="PADDING_RIGHT"
          :ancho-grafico="ANCHO"
          :y-base="PADDING_TOP + PLOT_HEIGHT"
          :y-texto="ALTO - 10"
          :tiene-datos="tieneDatos"
        />

        <!-- Líneas de referencia horizontal para Potencia Contratada (Punta y Fuera de Punta) -->
        <PowerChartUmbrales
          v-if="tieneDatos && hayUmbrales"
          :x-inicio="PADDING_LEFT"
          :x-fin="ANCHO - PADDING_RIGHT"
          :umbral-fuera-punta-w="props.umbralFueraPuntaW"
          :umbral-punta-w="props.umbralPuntaW"
          :calcular-y="calcularY"
          :padding-top="PADDING_TOP"
          :plot-height="PLOT_HEIGHT"
        />

        <!-- Líneas de series multilínea + overlay en vivo -->
        <PowerChartSeriesSvg
          v-if="tieneDatos"
          :lecturas-visibles="lecturasVisibles"
          :indice-inicio-vivo="indiceInicioVivo"
          :hay-tramo-vivo="hayTramoVivo"
          :ver-total="verTotal"
          :ver-fase-r="verFaseR"
          :ver-fase-s="verFaseS"
          :ver-fase-t="verFaseT"
          :escalar-x="escalarX"
          :calcular-y="calcularY"
          :valor-maximo="valorMaximo"
          :layout="layout"
          :ultima-lectura="ultimaLectura"
          :posicion-vivo-x="posicionVivoX"
        />

        <!-- Marcadores discretos cuando hay baja densidad de puntos (<= 15) para claridad visual -->
        <PowerChartMarcadores
          v-if="tieneDatos && lecturasVisibles.length <= 15"
          :lecturas="lecturasVisibles"
          :ver-fase-r="verFaseR"
          :ver-fase-s="verFaseS"
          :ver-fase-t="verFaseT"
          :ver-total="verTotal"
          :escalar-x="escalarX"
          :calcular-y="calcularY"
        />

        <!-- Mira vertical y puntos activos al hacer hover -->
        <g v-if="lecturaActiva" class="hover-overlay">
          <MiraHoverPotencia
            :x="posicionHoverX"
            :y-top="PADDING_TOP"
            :y-bottom="PADDING_TOP + PLOT_HEIGHT"
            :mostrar-r="verFaseR && lecturaActiva.fase_r.net_active_power_W !== null"
            :y-r="calcularY(lecturaActiva.fase_r.net_active_power_W)"
            :mostrar-s="verFaseS && lecturaActiva.fase_s.net_active_power_W !== null"
            :y-s="calcularY(lecturaActiva.fase_s.net_active_power_W)"
            :mostrar-t="verFaseT && lecturaActiva.fase_t.net_active_power_W !== null"
            :y-t="calcularY(lecturaActiva.fase_t.net_active_power_W)"
            :mostrar-total="verTotal && lecturaActiva.potencia_activa_total_W !== null"
            :y-total="calcularY(lecturaActiva.potencia_activa_total_W)"
          />
        </g>

        <!-- Rectángulo indicador de selección por arrastre (Brush Selection) -->
        <rect
          v-if="rectanguloSeleccion"
          data-test="brush-selection-rect"
          :x="rectanguloSeleccion.x"
          :y="rectanguloSeleccion.y"
          :width="rectanguloSeleccion.width"
          :height="rectanguloSeleccion.height"
          fill="rgba(59, 130, 246, 0.2)"
          stroke="#3b82f6"
          stroke-width="1.5"
          stroke-dasharray="4 2"
          class="pointer-events-none"
        />

        <!-- Mensaje de estado sin datos -->
        <MensajeSinDatos
          :tiene-datos="tieneDatos"
          :ancho="ANCHO"
          :alto="ALTO"
          :texto="textoSinDatos"
        />
      </svg>

      <!-- Botón para restablecer el zoom aplicado por arrastre (ISO 9241-210) -->
      <button
        v-if="rangoZoom"
        type="button"
        data-test="btn-reset-zoom"
        class="absolute top-2 right-2 z-20 inline-flex items-center gap-1.5 rounded-lg border border-primary/40 bg-neutral-900/90 px-3 py-2 min-h-[48px] min-w-[48px] text-xs font-semibold text-primary shadow-md backdrop-blur transition-all duration-150 ease-out active:scale-95 cursor-pointer touch-manipulation hover:bg-neutral-800"
        @click="restablecerZoom"
      >
        <svg class="h-3.5 w-3.5" viewBox="0 0 20 20" fill="currentColor">
          <path
            fill-rule="evenodd"
            d="M4 2a1 1 0 011 1v2.101a7.002 7.002 0 0111.601 2.566 1 1 0 11-1.885.666A5.002 5.002 0 005.999 7H9a1 1 0 010 2H4a1 1 0 01-1-1V3a1 1 0 011-1zm.008 9.057a1 1 0 011.276.61A5.002 5.002 0 0014.001 13H11a1 1 0 110-2h5a1 1 0 011 1v5a1 1 0 11-2 0v-2.101a7.002 7.002 0 01-11.601-2.566 1 1 0 01.61-1.276z"
            clip-rule="evenodd"
          />
        </svg>
        <span>Restablecer Zoom</span>
      </button>

      <!-- Tooltip interactivo flotante estilo Google Charts -->
      <PowerChartTooltip
        :lectura-activa="lecturaActiva"
        :posicion-hover-x="posicionHoverX"
        :ancho-grafico="ANCHO"
        :ver-total="verTotal"
        :ver-fase-r="verFaseR"
        :ver-fase-s="verFaseS"
        :ver-fase-t="verFaseT"
        :formatear-fecha="formatearTooltipFecha"
      />
    </div>

    <!-- Barra inferior: posición de la ventana (◀ ▶ Ahora) y exportación a la izquierda, ancho a la derecha -->
    <PowerChartBarraInferior
      :hasta="props.hasta"
      :rango-activo="rangoActivo"
      :datos-desde="props.datosDesde"
      :tiene-datos="tieneDatos"
      :cargando="props.cargando"
      @desplazar-ventana="(direccion) => emit('desplazarVentana', direccion)"
      @volver-ahora="emit('volverAhora')"
      @exportar-csv="alExportarCsv"
      @seleccionar-rango="seleccionarRango"
    />
  </div>
</template>
