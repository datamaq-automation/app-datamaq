<script setup lang="ts">
import MiraHoverPotencia from '@/features/telemetria/components/MiraHoverPotencia.vue'
import type { LecturaConOrigen } from '@/features/telemetria/stores/telemetria'

defineProps<{
  lecturaActiva?: LecturaConOrigen | null
  posicionHoverX: number
  paddingTop: number
  plotHeight: number
  verFaseR: boolean
  verFaseS: boolean
  verFaseT: boolean
  verTotal: boolean
  calcularY: (valor: number | null) => number
  rectanguloSeleccion: { x: number; y: number; width: number; height: number } | null
}>()
</script>

<template>
  <g>
    <!-- Mira vertical y puntos activos al hacer hover -->
    <g v-if="lecturaActiva" class="hover-overlay">
      <MiraHoverPotencia
        :x="posicionHoverX"
        :y-top="paddingTop"
        :y-bottom="paddingTop + plotHeight"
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
  </g>
</template>
