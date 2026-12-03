<script setup lang="ts">
import { computed, ref, watch } from 'vue'

import type { LecturaConOrigen } from '@/features/telemetria/stores/telemetria'
import {
  esInstalacionMonofasica,
  tieneTiInstalado,
} from '@/features/telemetria/dominio/configuracionFases'
import {
  nivelesLinealesY,
  redondearMaximoLimpio,
  techoConReferencia,
} from '@/shared/charts/escalas'
import { crearLayoutGrafico } from '@/shared/charts/layout'
import { useBrushZoom } from '@/shared/charts/useBrushZoom'
import { useHoverGrafico } from '@/shared/charts/useHoverGrafico'
import EjeX from '@/shared/ui/charts/EjeX.vue'
import GrillaEjeY from '@/shared/ui/charts/GrillaEjeY.vue'
import MensajeSinDatos from '@/shared/ui/charts/MensajeSinDatos.vue'
import TooltipGrafico from '@/shared/ui/charts/TooltipGrafico.vue'
import MiraHoverPotencia from '@/features/telemetria/components/MiraHoverPotencia.vue'
import NavegacionVentanaTemporal from '@/features/telemetria/components/NavegacionVentanaTemporal.vue'
import type { DireccionDesplazamiento } from '@/features/telemetria/dominio/navegacionTemporal'
import SerieLineaPotencia from '@/features/telemetria/components/SerieLineaPotencia.vue'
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
const PLOT_WIDTH = layout.plotWidth
const PLOT_HEIGHT = layout.plotHeight

// Control de visibilidad de series en leyenda (Por defecto SOLO Total Trifásico activo)
const verTotal = ref(true)
const verFaseR = ref(false)
const verFaseS = ref(false)
const verFaseT = ref(false)

// Normalización defensiva: aunque el servicio ya ordena ascendente, el trazado exige
// cronológico de izquierda a derecha. Se ordena una copia para no mutar la prop.
const lecturasOrdenadas = computed(() =>
  [...props.lecturas].sort((a, b) => a.registrado_en.localeCompare(b.registrado_en)),
)

const {
  rectanguloSeleccion,
  rangoZoom,
  enSeleccionZoom,
  iniciarArrastre,
  moverArrastre,
  finalizarArrastre,
  cancelarArrastre,
  restablecerZoom,
} = useBrushZoom(layout, (svgX) => resolverTimestamp(svgX))

// Dominio temporal real usado para posicionar todo en el eje X.
// Siempre anclado a la ventana activa (rangoActivo en horas) o al subrango de zoom:
// en vivo tMax es la lectura más reciente; en histórico, `hasta` (aunque haya pocos datos).
// tMin = tMax - ventana.
const dominioTemporal = computed(() => {
  const lista = lecturasOrdenadas.value
  if (lista.length === 0) return { tMin: 0, tMax: 0 }
  if (rangoZoom.value) {
    return {
      tMin: rangoZoom.value.inicioMs,
      tMax: rangoZoom.value.finMs,
    }
  }
  const tMax = props.hasta?.getTime() ?? new Date(lista[lista.length - 1]!.registrado_en).getTime()
  const ventanaMs = rangoActivo.value * 3_600_000

  return {
    tMin: tMax - ventanaMs,
    tMax,
  }
})

function resolverTimestamp(svgX: number): number {
  const { tMin, tMax } = dominioTemporal.value
  if (tMax <= tMin) return tMin
  const proporcion = (svgX - PADDING_LEFT) / PLOT_WIDTH
  return tMin + proporcion * (tMax - tMin)
}

function escalarX(timestampMs: number): number {
  const { tMin, tMax } = dominioTemporal.value
  if (tMax <= tMin) return PADDING_LEFT + PLOT_WIDTH / 2
  return PADDING_LEFT + ((timestampMs - tMin) / (tMax - tMin)) * PLOT_WIDTH
}

// Lecturas dentro del dominio visible: si hay datos fuera de ventana en memoria,
// solo se dibujan e interactúan las que caen dentro del dominio temporal activo.
const lecturasVisibles = computed(() => {
  const lista = lecturasOrdenadas.value
  if (lista.length === 0) return []
  const { tMin, tMax } = dominioTemporal.value
  if (rangoZoom.value) {
    const dentro = lista.filter((l) => {
      const ts = new Date(l.registrado_en).getTime()
      return ts >= tMin && ts <= tMax
    })
    return dentro.length > 0
      ? dentro
      : lista.filter((l) => new Date(l.registrado_en).getTime() >= tMin)
  }
  return lista.filter((l) => {
    const ts = new Date(l.registrado_en).getTime()
    return ts >= tMin && ts <= tMax
  })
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
const valorMaximo = computed(() => {
  // Enmienda D1 (#32): solo en la acometida MT la contratada entra en el techo, para que la línea
  // quede dentro del área. En mediciones parciales el techo sigue sin considerar los umbrales.
  const umbralEnEscala = props.incluirUmbralesEnEscala
    ? Math.max(props.umbralPuntaW ?? 0, props.umbralFueraPuntaW ?? 0)
    : 0
  if (props.potenciaReferenciaW !== null) {
    let max = 0
    for (const l of lecturasVisibles.value) {
      max = Math.max(max, l.potencia_activa_total_W ?? 0)
      if (verFaseR.value) max = Math.max(max, l.fase_r.net_active_power_W ?? 0)
      if (verFaseS.value) max = Math.max(max, l.fase_s.net_active_power_W ?? 0)
      if (verFaseT.value) max = Math.max(max, l.fase_t.net_active_power_W ?? 0)
    }
    return techoConReferencia(Math.max(max, umbralEnEscala), props.potenciaReferenciaW, 1000)
  }
  // Sin referencia: escala a las series visibles de la ventana (comportamiento previo).
  if (lecturasVisibles.value.length === 0) return 1000
  let max = 0
  for (const l of lecturasVisibles.value) {
    if (verTotal.value && l.potencia_activa_total_W) {
      max = Math.max(max, l.potencia_activa_total_W)
    }
    if (verFaseR.value && l.fase_r.net_active_power_W) {
      max = Math.max(max, l.fase_r.net_active_power_W)
    }
    if (verFaseS.value && l.fase_s.net_active_power_W) {
      max = Math.max(max, l.fase_s.net_active_power_W)
    }
    if (verFaseT.value && l.fase_t.net_active_power_W) {
      max = Math.max(max, l.fase_t.net_active_power_W)
    }
    // Fallback si todas están apagadas
    if (!verTotal.value && !verFaseR.value && !verFaseS.value && !verFaseT.value) {
      if (l.potencia_activa_total_W) max = Math.max(max, l.potencia_activa_total_W)
    }
  }
  return redondearMaximoLimpio(Math.max(max, umbralEnEscala), 1000)
})

// Niveles del eje Y (4 líneas de grilla horizontal estilo Google Charts)
const nivelesY = computed(() => nivelesLinealesY(valorMaximo.value, layout, formatearPotencia))

// Marcas temporales del eje X: 5 puntos equiespaciados en el DOMINIO TEMPORAL.
const marcasX = computed(() => {
  const n = lecturasVisibles.value.length
  if (n === 0) return []
  const { tMin, tMax } = dominioTemporal.value
  if (n === 1 || tMax <= tMin) {
    const ts = new Date(lecturasVisibles.value[0]!.registrado_en).getTime()
    return [{ x: escalarX(ts), etiqueta: formatearEjeX(lecturasVisibles.value[0]?.registrado_en) }]
  }

  const cantidadMarcas = 5
  const marcas = []
  const spanMs = tMax - tMin
  const incluirSegundos = spanMs < 5 * 60 * 1000

  for (let i = 0; i < cantidadMarcas; i++) {
    const frac = i / (cantidadMarcas - 1)
    const ts = tMin + frac * spanMs
    marcas.push({
      x: escalarX(ts),
      etiqueta: formatearEjeX(ts, incluirSegundos),
    })
  }
  return marcas
})

function formatearEjeX(entrada?: string | number, conSegundos: boolean = false): string {
  if (entrada === undefined) return ''
  try {
    const d = new Date(entrada)
    if (Number.isNaN(d.getTime())) return ''
    const { tMin, tMax } = dominioTemporal.value
    const spanHoras = (tMax - tMin) / 3_600_000

    if (spanHoras > 48) {
      return d.toLocaleDateString('es-AR', { day: '2-digit', month: '2-digit' })
    }
    if (spanHoras > 24) {
      return `${d.toLocaleDateString('es-AR', { day: '2-digit', month: '2-digit' })} ${d.toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit', hour12: false })}`
    }
    if (conSegundos) {
      return d.toLocaleTimeString('es-AR', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: false,
      })
    }
    return d.toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit', hour12: false })
  } catch (err) {
    logDebug('telemetria:power_chart:error_formatear_eje_x', {
      error: err instanceof Error ? err.message : String(err),
    })
    return ''
  }
}

function formatearTooltipFecha(isoString?: string): string {
  if (!isoString) return ''
  try {
    const d = new Date(isoString)
    if (Number.isNaN(d.getTime())) return ''
    // Día de la semana y fecha en todos los rangos: al navegar con ◀ ▶ se comparan días
    // (domingo vs. miércoles) y la hora sola no dice cuál se está mirando.
    // weekday se formatea aparte: combinado con day/month, es-AR usa "20-09" en vez de "20/09".
    const dia = d.toLocaleDateString('es-AR', { weekday: 'short' })
    const fecha = d.toLocaleDateString('es-AR', { day: '2-digit', month: '2-digit' })
    const hora = d.toLocaleTimeString('es-AR', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    })
    return `${dia} ${fecha} ${hora}`
  } catch (err) {
    logDebug('telemetria:power_chart:error_formatear_tooltip', {
      error: err instanceof Error ? err.message : String(err),
    })
    return ''
  }
}

function puntoXY(l: LecturaConOrigen, extractor: (l: LecturaConOrigen) => number | null): string {
  const v = extractor(l) ?? 0
  const x = escalarX(new Date(l.registrado_en).getTime())
  const y = PADDING_TOP + PLOT_HEIGHT - (v / valorMaximo.value) * PLOT_HEIGHT
  return `${x.toFixed(1)},${y.toFixed(1)}`
}

function generarPuntosSerie(extractor: (l: LecturaConOrigen) => number | null): string {
  return lecturasVisibles.value.map((l) => puntoXY(l, extractor)).join(' ')
}

// Sub-tramo "en vivo": desde el punto histórico anterior (ancla, para no dejar un salto visual)
// hasta el final. Se dibuja como overlay punteado encima de la polyline sólida completa.
function generarPuntosSerieVivo(extractor: (l: LecturaConOrigen) => number | null): string {
  const idx = indiceInicioVivo.value
  if (idx === -1) return ''
  const inicio = Math.max(idx - 1, 0)
  return lecturasVisibles.value
    .slice(inicio)
    .map((l) => puntoXY(l, extractor))
    .join(' ')
}

const puntosTotal = computed(() => generarPuntosSerie((l) => l.potencia_activa_total_W))
const puntosR = computed(() => generarPuntosSerie((l) => l.fase_r.net_active_power_W))
const puntosS = computed(() => generarPuntosSerie((l) => l.fase_s.net_active_power_W))
const puntosT = computed(() => generarPuntosSerie((l) => l.fase_t.net_active_power_W))

const puntosTotalVivo = computed(() => generarPuntosSerieVivo((l) => l.potencia_activa_total_W))
const puntosRVivo = computed(() => generarPuntosSerieVivo((l) => l.fase_r.net_active_power_W))
const puntosSVivo = computed(() => generarPuntosSerieVivo((l) => l.fase_s.net_active_power_W))
const puntosTVivo = computed(() => generarPuntosSerieVivo((l) => l.fase_t.net_active_power_W))

// Manejo de interacción de cursor / hover para tooltip
const {
  indiceHover,
  alMoverMouse: alMoverMouseHover,
  alMoverTouch: alMoverTouchHover,
  alSalirMouse: alSalirMouseHover,
} = useHoverGrafico(layout, (mouseX: number) => {
  const n = lecturasVisibles.value.length
  if (n === 0) return null
  if (n === 1) return 0

  const { tMin, tMax } = dominioTemporal.value
  if (tMax <= tMin) return 0

  const ratio = (mouseX - PADDING_LEFT) / PLOT_WIDTH
  const objetivoMs = tMin + ratio * (tMax - tMin)

  let mejorIdx = 0
  let mejorDiff = Infinity
  for (let i = 0; i < n; i++) {
    const ts = new Date(lecturasVisibles.value[i]!.registrado_en).getTime()
    const diff = Math.abs(ts - objetivoMs)
    if (diff < mejorDiff) {
      mejorDiff = diff
      mejorIdx = i
    }
  }
  return mejorIdx
})

function alPresionarMouse(evento: MouseEvent): void {
  iniciarArrastre(evento.clientX, evento.currentTarget || evento.target)
}

function alMoverMouse(evento: MouseEvent): void {
  moverArrastre(evento.clientX, evento.currentTarget || evento.target)
  if (!enSeleccionZoom.value) {
    alMoverMouseHover(evento)
  }
}

function alSoltarMouse(): void {
  finalizarArrastre()
}

function alIniciarTouch(evento: TouchEvent): void {
  const touch = evento.touches[0]
  if (touch) {
    iniciarArrastre(touch.clientX, evento.currentTarget || evento.target)
  }
  alMoverTouchHover(evento)
}

function alMoverTouch(evento: TouchEvent): void {
  const touch = evento.touches[0]
  if (touch) {
    moverArrastre(touch.clientX, evento.currentTarget || evento.target)
  }
  alMoverTouchHover(evento)
}

function alFinalizarTouch(): void {
  finalizarArrastre()
  alSalirMouseHover()
}

function alSalirMouse(): void {
  cancelarArrastre()
  alSalirMouseHover()
}

const lecturaActiva = computed(() => {
  if (indiceHover.value === null || !lecturasVisibles.value[indiceHover.value]) return null
  return lecturasVisibles.value[indiceHover.value]
})

const posicionHoverX = computed(() => {
  if (indiceHover.value === null) return 0
  const lectura = lecturasVisibles.value[indiceHover.value]
  if (!lectura) return 0
  return escalarX(new Date(lectura.registrado_en).getTime())
})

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

const posicionYPunta = computed(() => {
  if (props.umbralPuntaW == null || props.umbralPuntaW <= 0) return null
  return calcularY(props.umbralPuntaW)
})

const umbralPuntaVisible = computed(() => {
  if (posicionYPunta.value === null) return false
  return posicionYPunta.value >= PADDING_TOP && posicionYPunta.value <= PADDING_TOP + PLOT_HEIGHT
})

const posicionYFueraPunta = computed(() => {
  if (props.umbralFueraPuntaW == null || props.umbralFueraPuntaW <= 0) return null
  return calcularY(props.umbralFueraPuntaW)
})

const umbralFueraPuntaVisible = computed(() => {
  if (posicionYFueraPunta.value === null) return false
  return (
    posicionYFueraPunta.value >= PADDING_TOP &&
    posicionYFueraPunta.value <= PADDING_TOP + PLOT_HEIGHT
  )
})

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
    <div v-if="tieneDatos" class="flex flex-wrap items-center justify-end gap-2 px-1 text-xs">
      <!-- Badge "EN VIVO": visible mientras el tramo final del gráfico venga del WebSocket -->
      <span
        v-if="hayTramoVivo"
        data-test="badge-en-vivo"
        class="mr-auto inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/40 bg-emerald-500/15 px-2 py-1 text-[10px] font-bold uppercase tracking-wide text-emerald-500"
      >
        <span class="relative flex h-2 w-2">
          <span
            class="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-500 opacity-75"
          ></span>
          <span class="relative inline-flex h-2 w-2 rounded-full bg-emerald-500"></span>
        </span>
        En vivo
      </span>

      <!-- Badge / Tooltip pedagógico de Potencia Contratada y Demanda Cuarto-Horaria -->
      <div
        v-if="hayUmbrales"
        data-test="tooltip-demanda-pedagogica"
        class="group relative inline-flex items-center gap-1.5 rounded-lg border border-dm-warning/40 bg-dm-warning/10 px-2 py-1 text-[11px] text-dm-warning cursor-help"
        :class="{ 'mr-auto': !hayTramoVivo }"
        tabindex="0"
        role="note"
        aria-label="Información sobre penalización por potencia contratada"
      >
        <span>⚡ Límite contratado</span>
        <span class="text-xs font-semibold text-dm-warning" aria-hidden="true">ⓘ</span>
        <div
          class="absolute left-0 sm:left-1/2 bottom-full mb-1.5 hidden sm:-translate-x-1/2 w-64 rounded-lg border border-dm-surface-2 bg-dm-surface-0 p-2.5 text-[11px] leading-relaxed text-dm-text-0 shadow-xl group-hover:block group-focus:block z-30 pointer-events-none"
        >
          <p class="font-semibold text-dm-warning mb-1">Control de Demanda Cuarto-Horaria</p>
          <p class="text-dm-text-muted">
            La penalización comercial por exceso aplica sobre la potencia media integrada en bloques
            de 15 minutos (cuarto de hora), no sobre picos instantáneos breves de muestreo.
          </p>
        </div>
      </div>

      <button
        type="button"
        class="inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 min-h-[48px] min-w-[48px] font-medium transition-all duration-150 ease-out active:scale-95 cursor-pointer touch-manipulation"
        :class="
          verTotal
            ? 'border-dm-primary/40 bg-dm-primary/15 text-dm-primary shadow-sm font-semibold'
            : 'border-dm-text-0/10 text-dm-text-muted/60 opacity-60 hover:opacity-90'
        "
        @click="verTotal = !verTotal"
      >
        <span class="h-2.5 w-2.5 rounded-full bg-dm-primary"></span>
        <span class="sm:hidden font-mono font-bold">[3Φ]</span>
        <span class="hidden sm:inline">{{
          esMonofasico ? 'Potencia Total' : 'Total Trifásico [3Φ]'
        }}</span>
      </button>

      <!-- Fase R: Marrón [R / L1] (oculta en monofásico: coincide con "Potencia Total") -->
      <button
        v-if="tieneFaseR && !esMonofasico"
        type="button"
        class="inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 min-h-[48px] min-w-[48px] font-medium transition-all duration-150 ease-out active:scale-95 cursor-pointer touch-manipulation"
        :class="
          verFaseR
            ? 'border-dm-fase-r/50 bg-dm-fase-r/25 text-[#d97706] shadow-sm font-semibold'
            : 'border-dm-text-0/10 text-dm-text-muted/60 opacity-60 hover:opacity-90'
        "
        @click="verFaseR = !verFaseR"
      >
        <span
          class="h-2.5 w-2.5 rounded-full"
          :class="verFaseR ? 'bg-dm-fase-r' : 'bg-dm-text-muted/40'"
        ></span>
        <span class="sm:hidden font-mono font-bold">[R / L1]</span>
        <span class="hidden sm:inline">Fase R (Marrón) [R / L1]</span>
      </button>

      <!-- Fase S: Negro [S / L2] -->
      <button
        v-if="tieneFaseS"
        type="button"
        class="inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 min-h-[48px] min-w-[48px] font-medium transition-all duration-150 ease-out active:scale-95 cursor-pointer touch-manipulation"
        :class="
          verFaseS
            ? 'border-neutral-500 bg-neutral-800 text-neutral-100 shadow-sm font-semibold'
            : 'border-dm-text-0/10 text-dm-text-muted/60 opacity-60 hover:opacity-90'
        "
        @click="verFaseS = !verFaseS"
      >
        <span
          class="h-2.5 w-2.5 rounded-full border border-neutral-400"
          :class="verFaseS ? 'bg-neutral-900' : 'bg-dm-text-muted/40'"
        ></span>
        <span class="sm:hidden font-mono font-bold">[S / L2]</span>
        <span class="hidden sm:inline">Fase S (Negro) [S / L2]</span>
      </button>

      <!-- Fase T: Rojo [T / L3] -->
      <button
        v-if="tieneFaseT"
        type="button"
        class="inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 min-h-[48px] min-w-[48px] font-medium transition-all duration-150 ease-out active:scale-95 cursor-pointer touch-manipulation"
        :class="
          verFaseT
            ? 'border-red-500/50 bg-red-500/20 text-red-400 shadow-sm font-semibold'
            : 'border-dm-text-0/10 text-dm-text-muted/60 opacity-60 hover:opacity-90'
        "
        @click="verFaseT = !verFaseT"
      >
        <span
          class="h-2.5 w-2.5 rounded-full"
          :class="verFaseT ? 'bg-red-500' : 'bg-dm-text-muted/40'"
        ></span>
        <span class="sm:hidden font-mono font-bold">[T / L3]</span>
        <span class="hidden sm:inline">Fase T (Rojo) [T / L3]</span>
      </button>
    </div>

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
        <g v-if="tieneDatos && hayUmbrales" data-test="grupo-umbrales-contratados">
          <!-- Umbral Fuera de Punta -->
          <g
            v-if="umbralFueraPuntaVisible && posicionYFueraPunta !== null"
            data-test="umbral-fuera-punta"
          >
            <line
              :x1="PADDING_LEFT"
              :x2="ANCHO - PADDING_RIGHT"
              :y1="posicionYFueraPunta"
              :y2="posicionYFueraPunta"
              stroke="var(--color-dm-text-muted, #94a3b8)"
              stroke-width="1.5"
              stroke-dasharray="6 4"
              stroke-opacity="0.8"
            />
            <text
              :x="ANCHO - PADDING_RIGHT - 6"
              :y="posicionYFueraPunta - 4"
              text-anchor="end"
              class="fill-dm-text-muted text-[10px] font-semibold tracking-wider select-none pointer-events-none"
            >
              Fuera de Punta: {{ formatearPotencia(props.umbralFueraPuntaW) }}
            </text>
          </g>

          <!-- Umbral Punta -->
          <g v-if="umbralPuntaVisible && posicionYPunta !== null" data-test="umbral-punta">
            <line
              :x1="PADDING_LEFT"
              :x2="ANCHO - PADDING_RIGHT"
              :y1="posicionYPunta"
              :y2="posicionYPunta"
              stroke="var(--color-dm-warning, #f59e0b)"
              stroke-width="1.5"
              stroke-dasharray="6 4"
              stroke-opacity="0.9"
            />
            <text
              :x="ANCHO - PADDING_RIGHT - 6"
              :y="posicionYPunta - 4"
              text-anchor="end"
              class="fill-dm-warning text-[10px] font-bold tracking-wider select-none pointer-events-none"
            >
              Punta (18-23h): {{ formatearPotencia(props.umbralPuntaW) }}
            </text>
          </g>
        </g>

        <!-- Líneas de series multilínea estilo Google Charts con colores IRAM dinámicos -->
        <g v-if="tieneDatos">
          <!-- Serie Fase R: Marrón chocolate (on-demand) -->
          <SerieLineaPotencia
            v-if="verFaseR"
            :puntos="puntosR"
            color-var="var(--color-dm-fase-r)"
            :grosor="2.5"
            clase="transition-all duration-300 opacity-90"
          />

          <!-- Serie Fase S: Negro / Grafito visible (on-demand) -->
          <SerieLineaPotencia
            v-if="verFaseS"
            :puntos="puntosS"
            color-var="var(--color-dm-fase-s)"
            :grosor="2.5"
            clase="transition-all duration-300 opacity-90"
          />

          <!-- Serie Fase T: Rojo (on-demand) -->
          <SerieLineaPotencia
            v-if="verFaseT"
            :puntos="puntosT"
            color-var="var(--color-dm-fase-t)"
            :grosor="2.5"
            clase="transition-all duration-300 opacity-90"
          />

          <!-- Serie Total Trifásico: Línea gruesa Naranja DataMaq (Activa por defecto) -->
          <SerieLineaPotencia
            v-if="verTotal"
            :puntos="puntosTotal"
            :grosor="3"
            clase="stroke-dm-primary transition-all duration-300 shadow-sm"
          />
        </g>

        <!-- Overlay del tramo "en vivo" (alimentado por WebSocket): línea punteada superpuesta
             sobre el final de cada serie visible, ancla en el último punto histórico para no
             dejar un salto visual. -->
        <g v-if="tieneDatos && hayTramoVivo" data-test="tramo-vivo">
          <SerieLineaPotencia
            v-if="verFaseR"
            :puntos="puntosRVivo"
            color-var="var(--color-dm-fase-r)"
            :grosor="2.5"
            dasharray="4 3"
          />
          <SerieLineaPotencia
            v-if="verFaseS"
            :puntos="puntosSVivo"
            color-var="var(--color-dm-fase-s)"
            :grosor="2.5"
            dasharray="4 3"
          />
          <SerieLineaPotencia
            v-if="verFaseT"
            :puntos="puntosTVivo"
            color-var="var(--color-dm-fase-t)"
            :grosor="2.5"
            dasharray="4 3"
          />
          <SerieLineaPotencia
            v-if="verTotal"
            :puntos="puntosTotalVivo"
            :grosor="3"
            dasharray="4 3"
            clase="stroke-dm-primary"
          />

          <!-- Punto pulsante en el extremo más reciente -->
          <circle
            v-if="verTotal && ultimaLectura"
            :cx="posicionVivoX"
            :cy="calcularY(ultimaLectura.potencia_activa_total_W)"
            r="7"
            class="fill-dm-primary opacity-60 animate-ping"
          />
          <circle
            v-if="verTotal && ultimaLectura"
            :cx="posicionVivoX"
            :cy="calcularY(ultimaLectura.potencia_activa_total_W)"
            r="4"
            class="fill-dm-primary stroke-dm-bg-0"
            stroke-width="1.5"
          />
        </g>

        <!-- Marcadores discretos cuando hay baja densidad de puntos (<= 15) para claridad visual -->
        <g
          v-if="tieneDatos && lecturasVisibles.length <= 15"
          class="marcadores-baja-densidad pointer-events-none"
        >
          <template v-for="(lectura, idx) in lecturasVisibles" :key="lectura.id ?? idx">
            <!-- Fase R -->
            <circle
              v-if="verFaseR && lectura.fase_r?.net_active_power_W !== null"
              :cx="escalarX(new Date(lectura.registrado_en).getTime())"
              :cy="calcularY(lectura.fase_r.net_active_power_W)"
              r="2.5"
              :fill="'var(--color-dm-fase-r)'"
              class="stroke-dm-bg-0"
              stroke-width="1"
              data-test="punto-muestra"
            />
            <!-- Fase S -->
            <circle
              v-if="verFaseS && lectura.fase_s?.net_active_power_W !== null"
              :cx="escalarX(new Date(lectura.registrado_en).getTime())"
              :cy="calcularY(lectura.fase_s.net_active_power_W)"
              r="2.5"
              :fill="'var(--color-dm-fase-s)'"
              class="stroke-dm-bg-0"
              stroke-width="1"
              data-test="punto-muestra"
            />
            <!-- Fase T -->
            <circle
              v-if="verFaseT && lectura.fase_t?.net_active_power_W !== null"
              :cx="escalarX(new Date(lectura.registrado_en).getTime())"
              :cy="calcularY(lectura.fase_t.net_active_power_W)"
              r="2.5"
              :fill="'var(--color-dm-fase-t)'"
              class="stroke-dm-bg-0"
              stroke-width="1"
              data-test="punto-muestra"
            />
            <!-- Total Trifásico -->
            <circle
              v-if="verTotal && lectura.potencia_activa_total_W !== null"
              :cx="escalarX(new Date(lectura.registrado_en).getTime())"
              :cy="calcularY(lectura.potencia_activa_total_W)"
              r="3"
              class="fill-dm-primary stroke-dm-bg-0"
              stroke-width="1"
              data-test="punto-muestra"
            />
          </template>
        </g>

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
      <TooltipGrafico
        :visible="!!lecturaActiva"
        :estilo-posicion="{
          left: `${Math.min(Math.max((posicionHoverX / ANCHO) * 100, 5), 95)}%`,
          top: '10px',
          transform: posicionHoverX > ANCHO * 0.65 ? 'translateX(-105%)' : 'translateX(10px)',
        }"
      >
        <template v-if="lecturaActiva">
          <div class="mb-1.5 border-b border-dm-text-0/10 pb-1 font-bold text-dm-text-0">
            {{ formatearTooltipFecha(lecturaActiva.registrado_en) }}
            <span v-if="lecturaActiva.origen === 'vivo'" class="font-normal text-emerald-500"
              >(en vivo)</span
            >
          </div>
          <div class="space-y-1">
            <div
              v-if="verTotal"
              class="flex items-center justify-between gap-3 text-dm-primary font-bold"
            >
              <span class="inline-flex items-center gap-1">
                <span class="h-2 w-2 rounded-full bg-dm-primary"></span>
                Total:
              </span>
              <span>{{ formatearPotencia(lecturaActiva.potencia_activa_total_W) }}</span>
            </div>
            <div v-if="verFaseR" class="flex items-center justify-between gap-3 text-[#d97706]">
              <span class="inline-flex items-center gap-1">
                <span class="h-2 w-2 rounded-full bg-dm-fase-r"></span>
                <span class="font-mono text-xs font-bold">[R / L1]</span>
                Fase R (Marrón):
              </span>
              <span>{{ formatearPotencia(lecturaActiva.fase_r.net_active_power_W) }}</span>
            </div>
            <div v-if="verFaseS" class="flex items-center justify-between gap-3 text-neutral-200">
              <span class="inline-flex items-center gap-1">
                <span class="h-2 w-2 rounded-full bg-neutral-900 border border-neutral-400"></span>
                <span class="font-mono text-xs font-bold">[S / L2]</span>
                Fase S (Negro):
              </span>
              <span>{{ formatearPotencia(lecturaActiva.fase_s.net_active_power_W) }}</span>
            </div>
            <div v-if="verFaseT" class="flex items-center justify-between gap-3 text-red-400">
              <span class="inline-flex items-center gap-1">
                <span class="h-2 w-2 rounded-full bg-red-500"></span>
                <span class="font-mono text-xs font-bold">[T / L3]</span>
                Fase T (Rojo):
              </span>
              <span>{{ formatearPotencia(lecturaActiva.fase_t.net_active_power_W) }}</span>
            </div>
          </div>
        </template>
      </TooltipGrafico>
    </div>

    <!-- Barra inferior: posición de la ventana (◀ ▶ Ahora) y exportación a la izquierda, ancho a la derecha -->
    <div
      class="flex flex-wrap items-center justify-between gap-2 border-t border-dm-text-0/5 pt-2.5 px-1 text-xs"
    >
      <div class="flex flex-wrap items-center gap-2">
        <NavegacionVentanaTemporal
          :hasta="props.hasta"
          :rango-horas="rangoActivo"
          :datos-desde="props.datosDesde"
          @desplazar="(direccion) => emit('desplazarVentana', direccion)"
          @volver-ahora="emit('volverAhora')"
        />

        <button
          type="button"
          data-test="btn-exportar-csv"
          :disabled="!tieneDatos || props.cargando"
          aria-label="Exportar telemetría a archivo CSV"
          title="Exportar datos visibles a CSV"
          class="inline-flex items-center gap-1.5 rounded-lg border border-dm-text-0/10 bg-dm-surface-1/60 px-3 py-2 min-h-[48px] min-w-[48px] text-xs font-semibold text-dm-text-muted transition-all duration-150 ease-out active:scale-95 touch-manipulation disabled:opacity-40 disabled:cursor-not-allowed hover:text-dm-text-0 hover:border-dm-text-0/20"
          @click="alExportarCsv"
        >
          <svg class="h-3.5 w-3.5" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
            <path
              fill-rule="evenodd"
              d="M3 17a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm3.293-7.707a1 1 0 011.414 0L9 10.586V3a1 1 0 112 0v7.586l1.293-1.293a1 1 0 111.414 1.414l-3 3a1 1 0 01-1.414 0l-3-3a1 1 0 010-1.414z"
              clip-rule="evenodd"
            />
          </svg>
          <span class="hidden sm:inline">Exportar CSV</span>
          <span class="sm:hidden">CSV</span>
        </button>
      </div>
      <div
        role="group"
        aria-label="Ancho de la ventana temporal"
        class="inline-flex items-center rounded-lg border border-dm-text-0/10 bg-dm-surface-1/60 p-0.5"
      >
        <button
          data-test="rango-1h"
          type="button"
          class="rounded-md px-3 py-2 min-h-[48px] min-w-[48px] text-xs font-medium transition-all duration-150 ease-out active:scale-95 cursor-pointer touch-manipulation flex items-center justify-center"
          :class="
            rangoActivo === 1
              ? 'bg-dm-primary/20 text-dm-primary font-bold shadow-sm'
              : 'text-dm-text-muted hover:text-dm-text-0'
          "
          @click="seleccionarRango(1)"
        >
          <span class="sm:hidden">1h</span>
          <span class="hidden sm:inline">1 hora</span>
        </button>

        <button
          data-test="rango-8h"
          type="button"
          class="rounded-md px-3 py-2 min-h-[48px] min-w-[48px] text-xs font-medium transition-all duration-150 ease-out active:scale-95 cursor-pointer touch-manipulation flex items-center justify-center"
          :class="
            rangoActivo === 8
              ? 'bg-dm-primary/20 text-dm-primary font-bold shadow-sm'
              : 'text-dm-text-muted hover:text-dm-text-0'
          "
          @click="seleccionarRango(8)"
        >
          <span class="sm:hidden">8h</span>
          <span class="hidden sm:inline">8 horas</span>
        </button>

        <button
          data-test="rango-24h"
          type="button"
          class="rounded-md px-3 py-2 min-h-[48px] min-w-[48px] text-xs font-medium transition-all duration-150 ease-out active:scale-95 cursor-pointer touch-manipulation flex items-center justify-center"
          :class="
            rangoActivo === 24
              ? 'bg-dm-primary/20 text-dm-primary font-bold shadow-sm'
              : 'text-dm-text-muted hover:text-dm-text-0'
          "
          @click="seleccionarRango(24)"
        >
          <span class="sm:hidden">24h</span>
          <span class="hidden sm:inline">24 horas</span>
        </button>

        <button
          data-test="rango-7d"
          type="button"
          class="rounded-md px-3 py-2 min-h-[48px] min-w-[48px] text-xs font-medium transition-all duration-150 ease-out active:scale-95 cursor-pointer touch-manipulation flex items-center justify-center"
          :class="
            rangoActivo === 168
              ? 'bg-dm-primary/20 text-dm-primary font-bold shadow-sm'
              : 'text-dm-text-muted hover:text-dm-text-0'
          "
          @click="seleccionarRango(168)"
        >
          <span class="sm:hidden">7d</span>
          <span class="hidden sm:inline">Semana</span>
        </button>
      </div>
    </div>
  </div>
</template>
