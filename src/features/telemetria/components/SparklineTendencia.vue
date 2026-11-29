<script setup lang="ts">
import { computed } from 'vue'

const props = withDefaults(
  defineProps<{
    valores?: number[] | null
    ancho?: number
    alto?: number
    etiqueta?: string
    colorTrazo?: string
    colorPunto?: string
  }>(),
  {
    valores: () => [],
    ancho: 64,
    alto: 18,
    etiqueta: 'Micro-tendencia temporal en tiempo real',
    colorTrazo: 'currentColor',
    colorPunto: '#38bdf8',
  },
)

// ANSI/ISA-101.01: graficar entre 10 y 20 muestras más recientes
const muestras = computed(() => {
  if (!Array.isArray(props.valores)) return []
  return props.valores
    .filter((v): v is number => typeof v === 'number' && !Number.isNaN(v))
    .slice(-20)
})

const puntos = computed(() => {
  const vals = muestras.value
  const n = vals.length
  if (n === 0) return []

  const padX = 2
  const padY = 3
  const anchoUtil = props.ancho - padX * 2
  const altoUtil = props.alto - padY * 2

  if (n === 1) {
    return [{ x: props.ancho / 2, y: props.alto / 2, valor: vals[0] }]
  }

  const min = Math.min(...vals)
  const max = Math.max(...vals)
  const delta = max - min

  return vals.map((v, i) => {
    const x = padX + (i / (n - 1)) * anchoUtil
    // En SVG y=0 es arriba; mayor valor debe estar más arriba (menor y)
    const y = delta === 0 ? props.alto / 2 : props.alto - padY - ((v - min) / delta) * altoUtil
    return { x: Number(x.toFixed(1)), y: Number(y.toFixed(1)), valor: v }
  })
})

const rutaD = computed(() => {
  const pts = puntos.value
  if (pts.length < 2) return ''
  return pts.reduce((acc, pt, idx) => {
    return idx === 0 ? `M ${pt.x} ${pt.y}` : `${acc} L ${pt.x} ${pt.y}`
  }, '')
})

const ultimoPunto = computed(() => {
  const pts = puntos.value
  return pts.length > 0 ? pts[pts.length - 1] : null
})
</script>

<template>
  <svg
    v-if="muestras.length > 0"
    :width="ancho"
    :height="alto"
    :viewBox="`0 0 ${ancho} ${alto}`"
    role="img"
    :aria-label="etiqueta"
    class="shrink-0 inline-block overflow-visible text-slate-400"
    data-test="sparkline-tendencia"
  >
    <!-- Trazo de tendencia sobrio (ANSI/ISA-101.01) -->
    <path
      v-if="rutaD"
      :d="rutaD"
      fill="none"
      :stroke="colorTrazo"
      stroke-width="1.5"
      stroke-linecap="round"
      stroke-linejoin="round"
      data-test="sparkline-trazo"
    />
    <!-- Punto final destacado que marca el valor más reciente -->
    <circle
      v-if="ultimoPunto"
      :cx="ultimoPunto.x"
      :cy="ultimoPunto.y"
      r="2.5"
      :fill="colorPunto"
      stroke="var(--color-dm-bg-0, #0f172a)"
      stroke-width="1"
      data-test="sparkline-punto-final"
    />
  </svg>
</template>
