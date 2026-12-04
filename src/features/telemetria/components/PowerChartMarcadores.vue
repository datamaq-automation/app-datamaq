<script setup lang="ts">
import type { LecturaConOrigen } from '@/features/telemetria/stores/telemetria'

defineProps<{
  lecturas: LecturaConOrigen[]
  verFaseR: boolean
  verFaseS: boolean
  verFaseT: boolean
  verTotal: boolean
  escalarX: (ms: number) => number
  calcularY: (watts: number) => number
}>()
</script>

<template>
  <g class="marcadores-baja-densidad pointer-events-none">
    <template v-for="(lectura, idx) in lecturas" :key="lectura.id ?? idx">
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
</template>
