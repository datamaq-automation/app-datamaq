<script setup lang="ts">
import { computed, ref, watch } from 'vue'

import type { AcumuladoEnergia } from '@/core/types/telemetria'
import { formatearEnergia } from '@/shared/utils/format'

const props = withDefaults(
  defineProps<{
    energias: AcumuladoEnergia[]
    rango?: '30d' | '12m'
  }>(),
  {
    rango: '30d',
  },
)

const emit = defineEmits<{
  (e: 'cambiarRango', rango: '30d' | '12m', dias: number): void
  (e: 'update:rango', rango: '30d' | '12m'): void
}>()

const rangoActivo = ref(props.rango)
const indiceHover = ref<number | null>(null)

watch(
  () => props.rango,
  (nuevo) => {
    rangoActivo.value = nuevo
  },
)

function seleccionarRango(nuevoRango: '30d' | '12m'): void {
  rangoActivo.value = nuevoRango
  const dias = nuevoRango === '30d' ? 30 : 365
  emit('update:rango', nuevoRango)
  emit('cambiarRango', nuevoRango, dias)
}

interface ElementoEnergia {
  id: string | number
  etiquetaEje: string
  etiquetaTooltip: string
  valorKwh: number
  registradoEn?: string
}

// Normalización defensiva: trazado cronológico de izquierda a derecha, sin mutar la prop.
const energiasOrdenadas = computed(() =>
  [...props.energias].sort((a, b) => a.registrado_en.localeCompare(b.registrado_en)),
)

const elementosGrafico = computed<ElementoEnergia[]>(() => {
  if (energiasOrdenadas.value.length === 0) return []

  if (rangoActivo.value === '12m') {
    // Agrupación mensual por YYYY-MM
    const mapaMeses = new Map<string, { total: number; fecha: Date }>()

    for (const e of energiasOrdenadas.value) {
      if (!e.registrado_en) continue
      const d = new Date(e.registrado_en)
      if (Number.isNaN(d.getTime())) continue
      const anio = d.getUTCFullYear()
      const mes = String(d.getUTCMonth() + 1).padStart(2, '0')
      const clave = `${anio}-${mes}`
      const actual = mapaMeses.get(clave) ?? { total: 0, fecha: d }
      actual.total += e.net_active_energy_kwh ?? 0
      mapaMeses.set(clave, actual)
    }

    const mesesOrdenados = Array.from(mapaMeses.entries()).sort((a, b) => a[0].localeCompare(b[0]))

    return mesesOrdenados.map(([clave, item]) => {
      const nombreMes = item.fecha.toLocaleDateString('es-AR', {
        month: 'short',
      })
      const mesCompleto = item.fecha.toLocaleDateString('es-AR', {
        month: 'long',
        year: 'numeric',
      })
      return {
        id: clave,
        etiquetaEje: nombreMes.charAt(0).toUpperCase() + nombreMes.slice(1).replace('.', ''),
        etiquetaTooltip: mesCompleto.charAt(0).toUpperCase() + mesCompleto.slice(1),
        valorKwh: item.total,
      }
    })
  }

  // Modo 30 días: 1 elemento por registro diario
  return energiasOrdenadas.value.map((e, idx) => {
    const d = e.registrado_en ? new Date(e.registrado_en) : null
    const fechaValida = d && !Number.isNaN(d.getTime())

    const etiquetaEje = fechaValida
      ? d.toLocaleDateString('es-AR', { day: '2-digit', month: '2-digit' })
      : `D${idx + 1}`

    const etiquetaTooltip = fechaValida
      ? d.toLocaleDateString('es-AR', {
          day: '2-digit',
          month: '2-digit',
          year: 'numeric',
        })
      : `Lectura #${idx + 1}`

    return {
      id: e.id ?? idx,
      etiquetaEje,
      etiquetaTooltip,
      valorKwh: e.net_active_energy_kwh ?? 0,
      registradoEn: e.registrado_en,
    }
  })
})

const tieneDatos = computed(() => elementosGrafico.value.length > 0)

const totalKwh = computed(() => {
  return elementosGrafico.value.reduce((acc, curr) => acc + curr.valorKwh, 0)
})

const promedioKwh = computed(() => {
  const n = elementosGrafico.value.length
  if (n === 0) return 0
  return totalKwh.value / n
})

const ANCHO = 600
const ALTO = 240
const PADDING_TOP = 20
const PADDING_BOTTOM = 35
const PADDING_LEFT = 65
const PADDING_RIGHT = 20

const PLOT_WIDTH = ANCHO - PADDING_LEFT - PADDING_RIGHT
const PLOT_HEIGHT = ALTO - PADDING_TOP - PADDING_BOTTOM

const valorMaximo = computed(() => {
  const max = Math.max(...elementosGrafico.value.map((e) => e.valorKwh), 0)
  const base = max > 0 ? max * 1.15 : 100
  const magnitud = Math.pow(10, Math.floor(Math.log10(base)))
  return Math.ceil(base / magnitud) * magnitud
})

const nivelesY = computed(() => {
  const max = valorMaximo.value
  return [0, 0.25, 0.5, 0.75, 1.0].map((frac) => {
    const valor = max * frac
    const y = PADDING_TOP + PLOT_HEIGHT - frac * PLOT_HEIGHT
    return {
      valor,
      etiqueta: formatearEnergia(valor),
      y,
    }
  })
})

const barrasSvg = computed(() => {
  const items = elementosGrafico.value
  const n = items.length
  if (n === 0) return []

  const max = valorMaximo.value
  const slotWidth = PLOT_WIDTH / n
  const barWidth = Math.min(Math.max(slotWidth * 0.65, 4), 28)

  return items.map((item, i) => {
    const altura = (item.valorKwh / max) * PLOT_HEIGHT
    const x = PADDING_LEFT + i * slotWidth + (slotWidth - barWidth) / 2
    const y = PADDING_TOP + PLOT_HEIGHT - altura
    return {
      ...item,
      x,
      y,
      width: barWidth,
      height: Math.max(altura, 2),
      slotX: PADDING_LEFT + i * slotWidth,
      slotWidth,
    }
  })
})

const marcasX = computed(() => {
  const items = elementosGrafico.value
  const n = items.length
  if (n === 0) return []

  if (n <= 12) {
    const slotWidth = PLOT_WIDTH / n
    return items.map((item, i) => ({
      x: PADDING_LEFT + i * slotWidth + slotWidth / 2,
      etiqueta: item.etiquetaEje,
    }))
  }

  const cantidadMarcas = 5
  const paso = (n - 1) / (cantidadMarcas - 1)
  const marcas = []
  for (let i = 0; i < cantidadMarcas; i++) {
    const idx = Math.round(i * paso)
    const item = items[idx]
    if (!item) continue
    const slotWidth = PLOT_WIDTH / n
    const x = PADDING_LEFT + idx * slotWidth + slotWidth / 2
    marcas.push({
      x,
      etiqueta: item.etiquetaEje,
    })
  }
  return marcas
})

const elementoActivo = computed(() => {
  if (indiceHover.value === null || !barrasSvg.value[indiceHover.value]) return null
  return barrasSvg.value[indiceHover.value]
})

function alMoverMouse(evento: MouseEvent): void {
  const svg = (evento.currentTarget || evento.target) as SVGSVGElement | null
  if (!svg || typeof svg.getBoundingClientRect !== 'function' || barrasSvg.value.length === 0) {
    indiceHover.value = null
    return
  }

  const rect = svg.getBoundingClientRect()
  const width = rect.width > 0 ? rect.width : ANCHO
  const mouseX = ((evento.clientX - rect.left) / width) * ANCHO

  if (mouseX < PADDING_LEFT || mouseX > ANCHO - PADDING_RIGHT) {
    indiceHover.value = null
    return
  }

  const slotWidth = PLOT_WIDTH / barrasSvg.value.length
  const idx = Math.floor((mouseX - PADDING_LEFT) / slotWidth)
  indiceHover.value = Math.max(0, Math.min(idx, barrasSvg.value.length - 1))
}

function alMoverTouch(evento: TouchEvent): void {
  const touch = evento.touches[0]
  if (!touch) {
    indiceHover.value = null
    return
  }
  const svg = (evento.currentTarget || evento.target) as SVGSVGElement | null
  if (!svg || typeof svg.getBoundingClientRect !== 'function' || barrasSvg.value.length === 0) {
    indiceHover.value = null
    return
  }
  const rect = svg.getBoundingClientRect()
  const width = rect.width > 0 ? rect.width : ANCHO
  const touchX = ((touch.clientX - rect.left) / width) * ANCHO

  if (touchX < PADDING_LEFT || touchX > ANCHO - PADDING_RIGHT) {
    indiceHover.value = null
    return
  }

  const slotWidth = PLOT_WIDTH / barrasSvg.value.length
  const idx = Math.floor((touchX - PADDING_LEFT) / slotWidth)
  indiceHover.value = Math.max(0, Math.min(idx, barrasSvg.value.length - 1))
}

function alSalirMouse(): void {
  indiceHover.value = null
}
</script>

<template>
  <div class="flex flex-col gap-3">
    <!-- Header con KPIs de Resumen del Período -->
    <div
      v-if="tieneDatos"
      class="flex flex-wrap items-center justify-between gap-3 border-b border-dm-text-0/5 pb-2.5 px-1 text-xs"
    >
      <div class="flex items-baseline gap-2">
        <span class="text-dm-text-muted font-medium">Consumo Total:</span>
        <span
          data-test="energia-total-periodo"
          class="text-base font-extrabold text-dm-success sm:text-lg"
        >
          {{ formatearEnergia(totalKwh) }}
        </span>
      </div>

      <div class="flex items-baseline gap-2 text-dm-text-muted">
        <span>Promedio:</span>
        <span data-test="energia-promedio-periodo" class="font-bold text-dm-text-0">
          {{ formatearEnergia(promedioKwh) }}
          <span class="text-[10px] font-normal text-dm-text-muted">
            / {{ rangoActivo === '12m' ? 'mes' : 'día' }}
          </span>
        </span>
      </div>
    </div>

    <!-- Contenedor del Gráfico de Barras SVG -->
    <div class="relative h-60 w-full">
      <svg
        :viewBox="`0 0 ${ANCHO} ${ALTO}`"
        class="h-full w-full select-none touch-pan-y"
        role="img"
        aria-label="Gráfico interactivo de barras de energía acumulada"
        @mousemove="alMoverMouse"
        @mouseleave="alSalirMouse"
        @touchstart.passive="alMoverTouch"
        @touchmove.passive="alMoverTouch"
        @touchend="alSalirMouse"
      >
        <!-- Definición de gradiente verde energía -->
        <defs>
          <linearGradient id="grad-energia-barras" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="var(--color-dm-success)" stop-opacity="0.95" />
            <stop offset="100%" stop-color="var(--color-dm-success)" stop-opacity="0.65" />
          </linearGradient>
          <linearGradient id="grad-energia-barras-hover" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="var(--color-dm-success)" stop-opacity="1" />
            <stop offset="100%" stop-color="var(--color-dm-success)" stop-opacity="0.85" />
          </linearGradient>
        </defs>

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

        <!-- Barras de energía -->
        <g v-if="tieneDatos" class="barras-container">
          <g v-for="(barra, idx) in barrasSvg" :key="barra.id">
            <!-- Zona de hover transparente de slot completo para facilitar interacción -->
            <rect
              :x="barra.slotX"
              :y="PADDING_TOP"
              :width="barra.slotWidth"
              :height="PLOT_HEIGHT"
              fill="transparent"
              class="cursor-pointer"
              @mouseenter="indiceHover = idx"
              @mouseleave="indiceHover = null"
            />

            <!-- Barra visible con bordes redondeados superiores -->
            <rect
              :x="barra.x"
              :y="barra.y"
              :width="barra.width"
              :height="barra.height"
              rx="3"
              ry="3"
              class="barra-energia transition-all duration-200"
              :fill="
                indiceHover === idx
                  ? 'url(#grad-energia-barras-hover)'
                  : 'url(#grad-energia-barras)'
              "
              :class="{
                'filter drop-shadow-[0_0_8px_rgba(37,211,102,0.5)]': indiceHover === idx,
              }"
              @mouseenter="indiceHover = idx"
              @mouseleave="indiceHover = null"
            />
          </g>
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

      <!-- Tooltip interactivo flotante -->
      <div
        v-if="elementoActivo"
        class="tooltip-energia pointer-events-none absolute z-20 rounded-xl border border-dm-border-0 bg-dm-surface-0/95 p-3 text-xs shadow-2xl backdrop-blur transition-transform duration-75"
        :style="{
          left: `${Math.min(Math.max((elementoActivo.x / ANCHO) * 100, 5), 95)}%`,
          top: '10px',
          transform: elementoActivo.x > ANCHO * 0.65 ? 'translateX(-105%)' : 'translateX(10px)',
        }"
      >
        <div class="mb-1 border-b border-dm-text-0/10 pb-1 font-bold text-dm-text-0">
          {{ elementoActivo.etiquetaTooltip }}
        </div>
        <div class="flex items-center justify-between gap-3 text-dm-success font-bold">
          <span class="inline-flex items-center gap-1">
            <span class="h-2 w-2 rounded-full bg-dm-success"></span>
            Consumo:
          </span>
          <span>{{ formatearEnergia(elementoActivo.valorKwh) }}</span>
        </div>
      </div>
    </div>

    <!-- Selector inferior de Rango Temporal (30 días, 12 meses) -->
    <div
      class="flex flex-wrap items-center justify-between gap-2 border-t border-dm-text-0/5 pt-2.5 px-1 text-xs"
    >
      <span class="text-[11px] font-medium text-dm-text-muted">Período de energía:</span>
      <div
        class="inline-flex items-center rounded-lg border border-dm-text-0/10 bg-dm-surface-1/60 p-0.5"
      >
        <button
          data-test="rango-energia-30d"
          type="button"
          class="rounded-md px-2.5 py-1 text-xs font-medium transition-all duration-150 ease-out active:scale-95 cursor-pointer touch-manipulation"
          :class="
            rangoActivo === '30d'
              ? 'bg-dm-success/20 text-dm-success font-bold shadow-sm'
              : 'text-dm-text-muted hover:text-dm-text-0'
          "
          @click="seleccionarRango('30d')"
        >
          <span class="sm:hidden">30d</span>
          <span class="hidden sm:inline">Últimos 30 días</span>
        </button>

        <button
          data-test="rango-energia-12m"
          type="button"
          class="rounded-md px-2.5 py-1 text-xs font-medium transition-all duration-150 ease-out active:scale-95 cursor-pointer touch-manipulation"
          :class="
            rangoActivo === '12m'
              ? 'bg-dm-success/20 text-dm-success font-bold shadow-sm'
              : 'text-dm-text-muted hover:text-dm-text-0'
          "
          @click="seleccionarRango('12m')"
        >
          <span class="sm:hidden">12m</span>
          <span class="hidden sm:inline">Últimos 12 meses</span>
        </button>
      </div>
    </div>
  </div>
</template>
