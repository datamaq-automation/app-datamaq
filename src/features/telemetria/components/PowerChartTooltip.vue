<script setup lang="ts">
import type { LecturaConOrigen } from '@/features/telemetria/stores/telemetria'
import TooltipGrafico from '@/shared/ui/charts/TooltipGrafico.vue'
import { formatearPotencia } from '@/shared/utils/format'

defineProps<{
  lecturaActiva?: LecturaConOrigen | null
  posicionHoverX: number
  anchoGrafico: number
  verTotal: boolean
  verFaseR: boolean
  verFaseS: boolean
  verFaseT: boolean
  formatearFecha: (iso: string) => string
}>()
</script>

<template>
  <TooltipGrafico
    :visible="!!lecturaActiva"
    :estilo-posicion="{
      left: `${Math.min(Math.max((posicionHoverX / anchoGrafico) * 100, 5), 95)}%`,
      top: '10px',
      transform: posicionHoverX > anchoGrafico * 0.65 ? 'translateX(-105%)' : 'translateX(10px)',
    }"
  >
    <template v-if="lecturaActiva">
      <div class="mb-1.5 border-b border-dm-text-0/10 pb-1 font-bold text-dm-text-0">
        {{ formatearFecha(lecturaActiva.registrado_en) }}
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
</template>
