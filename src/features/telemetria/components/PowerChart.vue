<script setup lang="ts">
import { computed, ref, toRefs, watch } from 'vue'

import type { LecturaConOrigen } from '@/features/telemetria/stores/telemetria'
import { usePowerChartEscalas } from '@/features/telemetria/composables/usePowerChartEscalas'
import { usePowerChartInteraccion } from '@/features/telemetria/composables/usePowerChartInteraccion'
import { formatearTooltipFechaPotencia } from '@/features/telemetria/dominio/powerChartCalculos'
import { useLayoutAdaptable } from '@/shared/charts/useLayoutAdaptable'
import EjeX from '@/shared/ui/charts/EjeX.vue'
import GrillaEjeY from '@/shared/ui/charts/GrillaEjeY.vue'
import MensajeSinDatos from '@/shared/ui/charts/MensajeSinDatos.vue'
import PowerChartBarraInferior from '@/features/telemetria/components/PowerChartBarraInferior.vue'
import PowerChartBotonZoom from '@/features/telemetria/components/PowerChartBotonZoom.vue'
import PowerChartLeyenda from '@/features/telemetria/components/PowerChartLeyenda.vue'
import PowerChartMarcadores from '@/features/telemetria/components/PowerChartMarcadores.vue'
import PowerChartOverlaysSvg from '@/features/telemetria/components/PowerChartOverlaysSvg.vue'
import PowerChartSeriesSvg from '@/features/telemetria/components/PowerChartSeriesSvg.vue'
import PowerChartTooltip from '@/features/telemetria/components/PowerChartTooltip.vue'
import PowerChartUmbrales from '@/features/telemetria/components/PowerChartUmbrales.vue'
import type { DireccionDesplazamiento } from '@/features/telemetria/dominio/navegacionTemporal'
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

const areaGrafico = ref<HTMLElement | null>(null)
const layout = useLayoutAdaptable(
  {
    ancho: 600,
    alto: 260,
    paddingTop: 20,
    paddingBottom: 35,
    paddingLeft: 76,
    paddingRight: 20,
  },
  areaGrafico,
)

const {
  ancho: ANCHO,
  alto: ALTO,
  paddingTop: PADDING_TOP,
  paddingLeft: PADDING_LEFT,
  paddingRight: PADDING_RIGHT,
  plotHeight: PLOT_HEIGHT,
} = toRefs(layout)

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

const {
  tieneFaseR,
  tieneFaseS,
  tieneFaseT,
  esMonofasico,
  tieneDatos,
  indiceInicioVivo,
  hayTramoVivo,
  valorMaximo,
  nivelesY,
  marcasX,
  calcularY,
  hayUmbrales,
  ultimaLectura,
  posicionVivoX,
  edadUltimaLectura,
  avisoSinDatosNuevos,
  textoSinDatos,
} = usePowerChartEscalas({
  lecturasVisibles,
  dominioTemporal,
  escalarX,
  layout,
  hasta: () => props.hasta,
  error: () => props.error,
  sinFases: () => props.sinFases,
  fasesConTi: () => props.fasesConTi,
  potenciaReferenciaW: () => props.potenciaReferenciaW,
  incluirUmbralesEnEscala: () => props.incluirUmbralesEnEscala,
  umbralPuntaW: () => props.umbralPuntaW,
  umbralFueraPuntaW: () => props.umbralFueraPuntaW,
  verTotal,
  verFaseR,
  verFaseS,
  verFaseT,
})

/** Solo se afirma «En vivo» con el enlace activo y lecturas recientes. */
const enVivoReal = computed(
  () => props.estadoConexion === 'conectado' && !avisoSinDatosNuevos.value,
)

const formatearTooltipFecha = formatearTooltipFechaPotencia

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
      :hay-tramo-vivo="hayTramoVivo && enVivoReal"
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
      ref="areaGrafico"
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

        <!-- Mira vertical en hover y rectángulo de selección (Brush Selection) -->
        <PowerChartOverlaysSvg
          :lectura-activa="lecturaActiva"
          :posicion-hover-x="posicionHoverX"
          :padding-top="PADDING_TOP"
          :plot-height="PLOT_HEIGHT"
          :ver-fase-r="verFaseR"
          :ver-fase-s="verFaseS"
          :ver-fase-t="verFaseT"
          :ver-total="verTotal"
          :calcular-y="calcularY"
          :rectangulo-seleccion="rectanguloSeleccion"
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
      <PowerChartBotonZoom v-if="rangoZoom" @restablecer="restablecerZoom" />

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
      :en-vivo-real="enVivoReal"
      @desplazar-ventana="(direccion) => emit('desplazarVentana', direccion)"
      @volver-ahora="emit('volverAhora')"
      @exportar-csv="alExportarCsv"
      @seleccionar-rango="seleccionarRango"
    />
  </div>
</template>
