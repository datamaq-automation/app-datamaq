<script setup lang="ts">
import { computed } from 'vue'

export type ZonaCosPhi = 'optimo' | 'advertencia' | 'critico' | 'sin_datos'

const props = withDefaults(
  defineProps<{
    valor?: number | null
    anchoPx?: number
    altoPx?: number
  }>(),
  {
    valor: null,
    anchoPx: 56,
    altoPx: 10,
  },
)

const valorNumerico = computed<number | null>(() => {
  if (props.valor === null || props.valor === undefined || Number.isNaN(props.valor)) {
    return null
  }
  return Math.min(Math.max(props.valor, 0), 1)
})

const zona = computed<ZonaCosPhi>(() => {
  if (valorNumerico.value === null) return 'sin_datos'
  if (valorNumerico.value >= 0.95) return 'optimo'
  if (valorNumerico.value >= 0.85) return 'advertencia'
  return 'critico'
})

const etiquetaZona = computed(() => {
  if (valorNumerico.value === null) return 'Sin datos de cos φ'
  const valFmt = valorNumerico.value.toFixed(2)
  if (zona.value === 'optimo') {
    return `cos φ = ${valFmt} — Óptimo / Sin penalización (≥ 0.95, Res. ENRE 628/2024)`
  }
  if (zona.value === 'advertencia') {
    return `cos φ = ${valFmt} — Apercibimiento preventivo (0.85 ≤ cos φ < 0.95, Res. ENRE 628/2024)`
  }
  return `cos φ = ${valFmt} — Penalización contractual activa (< 0.85, Res. ENRE 628/2024)`
})

/**
 * Mapeo de escala analógica [0.70 .. 1.00] en viewBox [0 .. 60].
 * 0.70 -> x=0 (inicio zona roja)
 * 0.85 -> x=30 (frontera roja / amarilla, 50% del span)
 * 0.95 -> x=50 (frontera amarilla / verde, ~83.3% del span)
 * 1.00 -> x=60 (final zona verde)
 */
const posicionX = computed<number>(() => {
  if (valorNumerico.value === null) return 0
  const ratio = Math.max(0, Math.min(1, (valorNumerico.value - 0.7) / 0.3))
  return Math.max(2, Math.min(58, ratio * 60))
})
</script>

<template>
  <div
    data-test="indicador-rango-cos-phi"
    :data-zona="zona"
    class="inline-flex items-center"
    :title="etiquetaZona"
  >
    <svg
      role="meter"
      aria-label="Indicador analógico de rango operativo cos φ (Res. ENRE 628/2024)"
      :aria-valuenow="valorNumerico ?? 0"
      aria-valuemin="0"
      aria-valuemax="1"
      :aria-valuetext="etiquetaZona"
      :width="anchoPx"
      :height="altoPx"
      viewBox="0 0 60 10"
      class="overflow-visible select-none"
    >
      <defs>
        <clipPath id="clip-pista-enre">
          <rect x="0" y="2" width="60" height="6" rx="3" />
        </clipPath>
      </defs>

      <!-- Fondo y segmentos de zona normativa ENRE 628/2024 -->
      <g clip-path="url(#clip-pista-enre)">
        <!-- Fondo base apagado -->
        <rect x="0" y="2" width="60" height="6" class="fill-dm-surface-2" />

        <!-- Zona Roja: cos φ < 0.85 (Penalización activa) -->
        <rect
          data-test="zona-roja"
          x="0"
          y="2"
          width="30"
          height="6"
          fill="#ef4444"
          fill-opacity="0.45"
        />

        <!-- Zona Amarilla: 0.85 <= cos φ < 0.95 (Apercibimiento) -->
        <rect
          data-test="zona-amarilla"
          x="30"
          y="2"
          width="20"
          height="6"
          fill="var(--color-dm-warning)"
          fill-opacity="0.55"
        />

        <!-- Zona Verde: cos φ >= 0.95 (Óptimo / Sin recargo) -->
        <rect
          data-test="zona-verde"
          x="50"
          y="2"
          width="10"
          height="6"
          fill="#10b981"
          fill-opacity="0.65"
        />

        <!-- Divisores de umbrales normativos -->
        <line x1="30" y1="2" x2="30" y2="8" stroke="rgba(0,0,0,0.4)" stroke-width="1" />
        <line x1="50" y1="2" x2="50" y2="8" stroke="rgba(0,0,0,0.4)" stroke-width="1" />
      </g>

      <!-- Borde del medidor analógico -->
      <rect
        x="0.5"
        y="2.5"
        width="59"
        height="5"
        rx="2.5"
        fill="none"
        class="stroke-dm-text-0/20"
        stroke-width="1"
      />

      <!-- Marcador analógico en contexto (Cursor de aguja / muesca) -->
      <g v-if="valorNumerico !== null" data-test="marcador-cursor">
        <line
          :x1="posicionX"
          y1="0"
          :x2="posicionX"
          y2="10"
          class="stroke-dm-text-0"
          stroke-width="2"
          stroke-linecap="round"
        />
        <circle
          :cx="posicionX"
          cy="5"
          r="2.5"
          :fill="
            zona === 'optimo'
              ? 'var(--color-dm-success, #10b981)'
              : zona === 'advertencia'
                ? 'var(--color-dm-warning)'
                : 'var(--color-dm-danger, #ef4444)'
          "
          stroke="#000"
          stroke-width="0.75"
        />
      </g>
    </svg>
  </div>
</template>
