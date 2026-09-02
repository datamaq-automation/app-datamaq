<script setup lang="ts">
import { computed, ref, watch } from 'vue'

import type { LecturaConOrigen } from '@/features/telemetria/stores/telemetria'
import { formatearPotencia } from '@/shared/utils/format'

const props = withDefaults(
  defineProps<{
    lecturas: LecturaConOrigen[]
    rangoHoras?: number
  }>(),
  {
    rangoHoras: 24,
  },
)

const emit = defineEmits<{
  (e: 'cambiarRango', horas: number): void
  (e: 'update:rangoHoras', horas: number): void
}>()

const rangoActivo = ref(props.rangoHoras)

watch(
  () => props.rangoHoras,
  (nuevo) => {
    rangoActivo.value = nuevo
  },
)

function seleccionarRango(horas: number): void {
  rangoActivo.value = horas
  emit('update:rangoHoras', horas)
  emit('cambiarRango', horas)
}

const ANCHO = 600
const ALTO = 260
const PADDING_TOP = 20
const PADDING_BOTTOM = 35
const PADDING_LEFT = 55
const PADDING_RIGHT = 20

const PLOT_WIDTH = ANCHO - PADDING_LEFT - PADDING_RIGHT
const PLOT_HEIGHT = ALTO - PADDING_TOP - PADDING_BOTTOM

// Control de visibilidad de series en leyenda (Por defecto SOLO Total Trifásico activo)
const verTotal = ref(true)
const verFaseR = ref(false)
const verFaseS = ref(false)
const verFaseT = ref(false)

// Control de tooltip interactivo
const indiceHover = ref<number | null>(null)

// Normalización defensiva: aunque el servicio ya ordena ascendente, el trazado exige
// cronológico de izquierda a derecha. Se ordena una copia para no mutar la prop.
const lecturasOrdenadas = computed(() =>
  [...props.lecturas].sort((a, b) => a.registrado_en.localeCompare(b.registrado_en)),
)

const tieneDatos = computed(() => lecturasOrdenadas.value.length > 0)

// Dominio temporal real (min/max de registrado_en) usado para posicionar todo en el eje X.
// Reemplaza el reparto por índice: el ancho se distribuye proporcional al tiempo transcurrido,
// no a la cantidad de puntos (evita que el tramo denso de WebSocket "estire" el gráfico).
const dominioTemporal = computed(() => {
  const lista = lecturasOrdenadas.value
  if (lista.length === 0) return { tMin: 0, tMax: 0 }
  return {
    tMin: new Date(lista[0]!.registrado_en).getTime(),
    tMax: new Date(lista[lista.length - 1]!.registrado_en).getTime(),
  }
})

function escalarX(timestampMs: number): number {
  const { tMin, tMax } = dominioTemporal.value
  if (tMax <= tMin) return PADDING_LEFT + PLOT_WIDTH / 2
  return PADDING_LEFT + ((timestampMs - tMin) / (tMax - tMin)) * PLOT_WIDTH
}

// Primer índice (sobre la lista ya ordenada por tiempo) cuyo origen es 'vivo' (WebSocket).
// No se asume que sean "los últimos K elementos": se busca explícitamente por si llega
// fuera de orden.
const indiceInicioVivo = computed(() =>
  lecturasOrdenadas.value.findIndex((l) => l.origen === 'vivo'),
)
const hayTramoVivo = computed(() => indiceInicioVivo.value !== -1)

// Cálculo del valor máximo para la escala del eje Y considerando las series visibles
const valorMaximo = computed(() => {
  if (lecturasOrdenadas.value.length === 0) return 1000
  let max = 0
  for (const l of lecturasOrdenadas.value) {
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
  // Redondeo hacia arriba a números limpios para la escala
  const base = max > 0 ? max * 1.15 : 1000
  const magnitud = Math.pow(10, Math.floor(Math.log10(base)))
  return Math.ceil(base / magnitud) * magnitud
})

// Niveles del eje Y (4 líneas de grilla horizontal estilo Google Charts)
const nivelesY = computed(() => {
  const max = valorMaximo.value
  return [0, 0.25, 0.5, 0.75, 1.0].map((frac) => {
    const valor = max * frac
    const y = PADDING_TOP + PLOT_HEIGHT - frac * PLOT_HEIGHT
    return {
      valor,
      etiqueta: formatearPotencia(valor),
      y,
    }
  })
})

// Marcas temporales del eje X: 5 puntos equiespaciados en el DOMINIO TEMPORAL (no por índice
// de lectura), para que las marcas reflejen el tiempo real sin agruparse en el tramo denso.
const marcasX = computed(() => {
  const n = lecturasOrdenadas.value.length
  if (n === 0) return []
  const { tMin, tMax } = dominioTemporal.value
  if (n === 1 || tMax <= tMin) {
    const hora = formatearEjeX(lecturasOrdenadas.value[0]?.registrado_en)
    return [{ x: PADDING_LEFT + PLOT_WIDTH / 2, etiqueta: hora }]
  }

  const cantidadMarcas = 5
  const marcas = []

  for (let i = 0; i < cantidadMarcas; i++) {
    const frac = i / (cantidadMarcas - 1)
    const ts = tMin + frac * (tMax - tMin)
    marcas.push({
      x: escalarX(ts),
      etiqueta: formatearEjeX(ts),
    })
  }
  return marcas
})

function formatearEjeX(entrada?: string | number): string {
  if (entrada === undefined) return ''
  try {
    const d = new Date(entrada)
    if (Number.isNaN(d.getTime())) return ''
    if (rangoActivo.value > 24) {
      return d.toLocaleDateString('es-AR', { day: '2-digit', month: '2-digit' })
    }
    return d.toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' })
  } catch {
    return ''
  }
}

function formatearTooltipFecha(isoString?: string): string {
  if (!isoString) return ''
  try {
    const d = new Date(isoString)
    if (Number.isNaN(d.getTime())) return ''
    if (rangoActivo.value > 24) {
      const fecha = d.toLocaleDateString('es-AR', { day: '2-digit', month: '2-digit' })
      const hora = d.toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' })
      return `${fecha} ${hora}`
    }
    return d.toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' })
  } catch {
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
  return lecturasOrdenadas.value.map((l) => puntoXY(l, extractor)).join(' ')
}

// Sub-tramo "en vivo": desde el punto histórico anterior (ancla, para no dejar un salto visual)
// hasta el final. Se dibuja como overlay punteado encima de la polyline sólida completa.
function generarPuntosSerieVivo(extractor: (l: LecturaConOrigen) => number | null): string {
  const idx = indiceInicioVivo.value
  if (idx === -1) return ''
  const inicio = Math.max(idx - 1, 0)
  return lecturasOrdenadas.value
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
function actualizarHoverPorX(mouseX: number): void {
  if (
    mouseX < PADDING_LEFT ||
    mouseX > ANCHO - PADDING_RIGHT ||
    lecturasOrdenadas.value.length === 0
  ) {
    indiceHover.value = null
    return
  }

  const n = lecturasOrdenadas.value.length
  if (n === 1) {
    indiceHover.value = 0
    return
  }

  const { tMin, tMax } = dominioTemporal.value
  if (tMax <= tMin) {
    indiceHover.value = 0
    return
  }

  const ratio = (mouseX - PADDING_LEFT) / PLOT_WIDTH
  const objetivoMs = tMin + ratio * (tMax - tMin)

  // Búsqueda del punto temporalmente más cercano al cursor (no el más cercano por índice):
  // con escala temporal real, la densidad de puntos ya no es uniforme.
  let mejorIdx = 0
  let mejorDiff = Infinity
  for (let i = 0; i < n; i++) {
    const ts = new Date(lecturasOrdenadas.value[i]!.registrado_en).getTime()
    const diff = Math.abs(ts - objetivoMs)
    if (diff < mejorDiff) {
      mejorDiff = diff
      mejorIdx = i
    }
  }
  indiceHover.value = mejorIdx
}

function alMoverMouse(evento: MouseEvent): void {
  const svg = (evento.currentTarget || evento.target) as SVGSVGElement | null
  if (!svg || typeof svg.getBoundingClientRect !== 'function') {
    indiceHover.value = null
    return
  }

  const rect = svg.getBoundingClientRect()
  const width = rect.width > 0 ? rect.width : ANCHO
  const mouseX = ((evento.clientX - rect.left) / width) * ANCHO
  actualizarHoverPorX(mouseX)
}

function alMoverTouch(evento: TouchEvent): void {
  const touch = evento.touches[0]
  if (!touch) {
    indiceHover.value = null
    return
  }
  const svg = (evento.currentTarget || evento.target) as SVGSVGElement | null
  if (!svg || typeof svg.getBoundingClientRect !== 'function') {
    indiceHover.value = null
    return
  }
  const rect = svg.getBoundingClientRect()
  const width = rect.width > 0 ? rect.width : ANCHO
  const touchX = ((touch.clientX - rect.left) / width) * ANCHO
  actualizarHoverPorX(touchX)
}

function alSalirMouse(): void {
  indiceHover.value = null
}

const lecturaActiva = computed(() => {
  if (indiceHover.value === null || !lecturasOrdenadas.value[indiceHover.value]) return null
  return lecturasOrdenadas.value[indiceHover.value]
})

const posicionHoverX = computed(() => {
  if (indiceHover.value === null) return 0
  const lectura = lecturasOrdenadas.value[indiceHover.value]
  if (!lectura) return 0
  return escalarX(new Date(lectura.registrado_en).getTime())
})

function calcularY(valor: number | null): number {
  const v = valor ?? 0
  return PADDING_TOP + PLOT_HEIGHT - (v / valorMaximo.value) * PLOT_HEIGHT
}

// Posición del punto pulsante "en vivo": siempre el último punto de la lista ordenada,
// mostrado sólo cuando hay al menos un punto de origen 'vivo'.
const ultimaLectura = computed(
  () => lecturasOrdenadas.value[lecturasOrdenadas.value.length - 1] ?? null,
)
const posicionVivoX = computed(() =>
  ultimaLectura.value ? escalarX(new Date(ultimaLectura.value.registrado_en).getTime()) : 0,
)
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

      <button
        type="button"
        class="inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 font-medium transition-all duration-150 ease-out active:scale-95 cursor-pointer touch-manipulation"
        :class="
          verTotal
            ? 'border-dm-primary/40 bg-dm-primary/15 text-dm-primary shadow-sm font-semibold'
            : 'border-dm-text-0/10 text-dm-text-muted/60 opacity-60 hover:opacity-90'
        "
        @click="verTotal = !verTotal"
      >
        <span class="h-2.5 w-2.5 rounded-full bg-dm-primary"></span>
        <span class="sm:hidden">Total</span>
        <span class="hidden sm:inline">Total Trifásico</span>
      </button>

      <!-- Fase R: Marrón -->
      <button
        type="button"
        class="inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 font-medium transition-all duration-150 ease-out active:scale-95 cursor-pointer touch-manipulation"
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
        <span class="sm:hidden">R</span>
        <span class="hidden sm:inline">Fase R (Marrón)</span>
      </button>

      <!-- Fase S: Negro -->
      <button
        type="button"
        class="inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 font-medium transition-all duration-150 ease-out active:scale-95 cursor-pointer touch-manipulation"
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
        <span class="sm:hidden">S</span>
        <span class="hidden sm:inline">Fase S (Negro)</span>
      </button>

      <!-- Fase T: Rojo -->
      <button
        type="button"
        class="inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 font-medium transition-all duration-150 ease-out active:scale-95 cursor-pointer touch-manipulation"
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
        <span class="sm:hidden">T</span>
        <span class="hidden sm:inline">Fase T (Rojo)</span>
      </button>
    </div>

    <!-- Contenedor del Gráfico de Líneas -->
    <div class="relative h-64 w-full">
      <svg
        :viewBox="`0 0 ${ANCHO} ${ALTO}`"
        preserveAspectRatio="none"
        class="h-full w-full select-none touch-pan-y"
        role="img"
        aria-label="Gráfico interactivo de potencia trifásica"
        @mousemove="alMoverMouse"
        @mouseleave="alSalirMouse"
        @touchstart.passive="alMoverTouch"
        @touchmove.passive="alMoverTouch"
        @touchend="alSalirMouse"
      >
        <!-- Grilla cartesiana horizontal y etiquetas del eje Y -->
        <g class="grilla-y">
          <g v-for="nivel in nivelesY" :key="nivel.y">
            <line
              :x1="PADDING_LEFT"
              :y1="nivel.y.toFixed(1)"
              :x2="ANCHO - PADDING_RIGHT"
              :y2="nivel.y.toFixed(1)"
              stroke="currentColor"
              class="stroke-dm-text-0/10"
              stroke-dasharray="3 3"
              stroke-width="1"
            />
            <text
              :x="PADDING_LEFT - 8"
              :y="(nivel.y + 3.5).toFixed(1)"
              text-anchor="end"
              font-size="9"
              font-weight="500"
              class="fill-dm-text-muted select-none"
            >
              {{ nivel.etiqueta }}
            </text>
          </g>
        </g>

        <!-- Eje X y marcas de tiempo -->
        <g v-if="tieneDatos" class="eje-x">
          <line
            :x1="PADDING_LEFT"
            :y1="PADDING_TOP + PLOT_HEIGHT"
            :x2="ANCHO - PADDING_RIGHT"
            :y2="PADDING_TOP + PLOT_HEIGHT"
            stroke="currentColor"
            class="stroke-dm-text-0/20"
            stroke-width="1.5"
          />
          <text
            v-for="(marca, idx) in marcasX"
            :key="idx"
            :x="marca.x.toFixed(1)"
            :y="ALTO - 10"
            text-anchor="middle"
            font-size="10"
            font-weight="500"
            class="fill-dm-text-muted select-none"
          >
            {{ marca.etiqueta }}
          </text>
        </g>

        <!-- Líneas de series multilínea estilo Google Charts con colores IRAM dinámicos -->
        <g v-if="tieneDatos">
          <!-- Serie Fase R: Marrón chocolate (on-demand) -->
          <polyline
            v-if="verFaseR"
            :points="puntosR"
            fill="none"
            stroke="var(--color-dm-fase-r)"
            stroke-width="2.5"
            stroke-linecap="round"
            stroke-linejoin="round"
            class="transition-all duration-300 opacity-90"
          />

          <!-- Serie Fase S: Negro / Grafito visible (on-demand) -->
          <polyline
            v-if="verFaseS"
            :points="puntosS"
            fill="none"
            stroke="var(--color-dm-fase-s)"
            stroke-width="2.5"
            stroke-linecap="round"
            stroke-linejoin="round"
            class="transition-all duration-300 opacity-90"
          />

          <!-- Serie Fase T: Rojo (on-demand) -->
          <polyline
            v-if="verFaseT"
            :points="puntosT"
            fill="none"
            stroke="var(--color-dm-fase-t)"
            stroke-width="2.5"
            stroke-linecap="round"
            stroke-linejoin="round"
            class="transition-all duration-300 opacity-90"
          />

          <!-- Serie Total Trifásico: Línea gruesa Naranja DataMaq (Activa por defecto) -->
          <polyline
            v-if="verTotal"
            :points="puntosTotal"
            fill="none"
            stroke-width="3"
            stroke-linecap="round"
            stroke-linejoin="round"
            class="stroke-dm-primary transition-all duration-300 shadow-sm"
          />
        </g>

        <!-- Overlay del tramo "en vivo" (alimentado por WebSocket): línea punteada superpuesta
             sobre el final de cada serie visible, ancla en el último punto histórico para no
             dejar un salto visual. -->
        <g v-if="tieneDatos && hayTramoVivo" data-test="tramo-vivo">
          <polyline
            v-if="verFaseR"
            :points="puntosRVivo"
            fill="none"
            stroke="var(--color-dm-fase-r)"
            stroke-width="2.5"
            stroke-linecap="round"
            stroke-linejoin="round"
            stroke-dasharray="4 3"
          />
          <polyline
            v-if="verFaseS"
            :points="puntosSVivo"
            fill="none"
            stroke="var(--color-dm-fase-s)"
            stroke-width="2.5"
            stroke-linecap="round"
            stroke-linejoin="round"
            stroke-dasharray="4 3"
          />
          <polyline
            v-if="verFaseT"
            :points="puntosTVivo"
            fill="none"
            stroke="var(--color-dm-fase-t)"
            stroke-width="2.5"
            stroke-linecap="round"
            stroke-linejoin="round"
            stroke-dasharray="4 3"
          />
          <polyline
            v-if="verTotal"
            :points="puntosTotalVivo"
            fill="none"
            stroke-width="3"
            stroke-linecap="round"
            stroke-linejoin="round"
            stroke-dasharray="4 3"
            class="stroke-dm-primary"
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

        <!-- Mira vertical y puntos activos al hacer hover -->
        <g v-if="lecturaActiva" class="hover-overlay">
          <!-- Línea vertical crosshair -->
          <line
            :x1="posicionHoverX"
            :y1="PADDING_TOP"
            :x2="posicionHoverX"
            :y2="PADDING_TOP + PLOT_HEIGHT"
            stroke="currentColor"
            class="stroke-dm-text-0/40"
            stroke-width="1.5"
            stroke-dasharray="2 2"
          />

          <!-- Puntos destacados sobre las líneas visibles -->
          <circle
            v-if="verFaseR && lecturaActiva.fase_r.net_active_power_W !== null"
            :cx="posicionHoverX"
            :cy="calcularY(lecturaActiva.fase_r.net_active_power_W)"
            r="4.5"
            style="fill: var(--color-dm-fase-r)"
            class="stroke-dm-bg-0"
            stroke-width="2"
          />
          <circle
            v-if="verFaseS && lecturaActiva.fase_s.net_active_power_W !== null"
            :cx="posicionHoverX"
            :cy="calcularY(lecturaActiva.fase_s.net_active_power_W)"
            r="4.5"
            style="fill: var(--color-dm-fase-s)"
            class="stroke-dm-bg-0"
            stroke-width="2"
          />
          <circle
            v-if="verFaseT && lecturaActiva.fase_t.net_active_power_W !== null"
            :cx="posicionHoverX"
            :cy="calcularY(lecturaActiva.fase_t.net_active_power_W)"
            r="4.5"
            style="fill: var(--color-dm-fase-t)"
            class="stroke-dm-bg-0"
            stroke-width="2"
          />
          <circle
            v-if="verTotal && lecturaActiva.potencia_activa_total_W !== null"
            :cx="posicionHoverX"
            :cy="calcularY(lecturaActiva.potencia_activa_total_W)"
            r="6"
            class="fill-dm-primary stroke-dm-bg-0"
            stroke-width="2.5"
          />
        </g>

        <!-- Mensaje de estado sin datos -->
        <text
          v-if="!tieneDatos"
          :x="ANCHO / 2"
          :y="ALTO / 2"
          text-anchor="middle"
          class="fill-dm-text-muted text-sm font-medium select-none"
        >
          Sin datos
        </text>
      </svg>

      <!-- Tooltip interactivo flotante estilo Google Charts -->
      <div
        v-if="lecturaActiva"
        class="pointer-events-none absolute z-20 rounded-xl border border-dm-border-0 bg-dm-surface-0/95 p-3 text-xs shadow-2xl backdrop-blur transition-transform duration-75"
        :style="{
          left: `${Math.min(Math.max((posicionHoverX / ANCHO) * 100, 5), 95)}%`,
          top: '10px',
          transform: posicionHoverX > ANCHO * 0.65 ? 'translateX(-105%)' : 'translateX(10px)',
        }"
      >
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
              Fase R (Marrón):
            </span>
            <span>{{ formatearPotencia(lecturaActiva.fase_r.net_active_power_W) }}</span>
          </div>
          <div v-if="verFaseS" class="flex items-center justify-between gap-3 text-neutral-200">
            <span class="inline-flex items-center gap-1">
              <span class="h-2 w-2 rounded-full bg-neutral-900 border border-neutral-400"></span>
              Fase S (Negro):
            </span>
            <span>{{ formatearPotencia(lecturaActiva.fase_s.net_active_power_W) }}</span>
          </div>
          <div v-if="verFaseT" class="flex items-center justify-between gap-3 text-red-400">
            <span class="inline-flex items-center gap-1">
              <span class="h-2 w-2 rounded-full bg-red-500"></span>
              Fase T (Rojo):
            </span>
            <span>{{ formatearPotencia(lecturaActiva.fase_t.net_active_power_W) }}</span>
          </div>
        </div>
      </div>
    </div>

    <!-- Selector inferior de Rango Temporal (2 horas, 24 horas, Semana) -->
    <div
      class="flex flex-wrap items-center justify-between gap-2 border-t border-dm-text-0/5 pt-2.5 px-1 text-xs"
    >
      <span class="text-[11px] font-medium text-dm-text-muted">Ventana temporal:</span>
      <div
        class="inline-flex items-center rounded-lg border border-dm-text-0/10 bg-dm-surface-1/60 p-0.5"
      >
        <button
          data-test="rango-2h"
          type="button"
          class="rounded-md px-2.5 py-1 text-xs font-medium transition-all duration-150 ease-out active:scale-95 cursor-pointer touch-manipulation"
          :class="
            rangoActivo === 2
              ? 'bg-dm-primary/20 text-dm-primary font-bold shadow-sm'
              : 'text-dm-text-muted hover:text-dm-text-0'
          "
          @click="seleccionarRango(2)"
        >
          <span class="sm:hidden">2h</span>
          <span class="hidden sm:inline">2 horas</span>
        </button>

        <button
          data-test="rango-24h"
          type="button"
          class="rounded-md px-2.5 py-1 text-xs font-medium transition-all duration-150 ease-out active:scale-95 cursor-pointer touch-manipulation"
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
          class="rounded-md px-2.5 py-1 text-xs font-medium transition-all duration-150 ease-out active:scale-95 cursor-pointer touch-manipulation"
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
