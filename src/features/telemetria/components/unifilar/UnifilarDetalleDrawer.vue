<script setup lang="ts">
import { computed } from 'vue'
import { useUnifilarStore } from '@/features/telemetria/stores/unifilar'
import {
  formatearAmperaje,
  formatearFactorPotencia,
  formatearPotencia,
  formatearTension,
} from '@/shared/utils/format'

const unifilarStore = useUnifilarStore()

const emit = defineEmits<{
  (e: 'close'): void
}>()

const nodo = computed(() => unifilarStore.nodoSeleccionado)
const alimentador = computed(() => {
  if (nodo.value && 'alimentador' in nodo.value) {
    return nodo.value.alimentador
  }
  return null
})

const telemetria = computed(() => alimentador.value?.telemetria_en_vivo?.instantanea ?? null)
</script>

<template>
  <div
    v-if="nodo"
    class="flex flex-col rounded-2xl border border-dm-text-0/10 bg-dm-surface-0 p-5 shadow-xl transition-all"
    data-test="unifilar-detalle-drawer"
  >
    <!-- Encabezado del Panel -->
    <div class="flex items-start justify-between border-b border-dm-text-0/10 pb-4">
      <div>
        <span
          class="inline-block rounded bg-dm-primary/10 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-dm-primary"
        >
          {{ nodo.tipo }}
        </span>
        <h3 class="mt-1 text-base font-bold text-dm-text-0">
          {{ nodo.titulo }}
        </h3>
        <p class="text-xs text-dm-text-muted">
          {{ nodo.subtitulo }}
        </p>
      </div>

      <button
        type="button"
        class="rounded-lg p-1 text-dm-text-muted hover:bg-dm-surface-1/60 hover:text-dm-text-0"
        title="Cerrar detalle"
        data-test="btn-cerrar-drawer"
        @click="emit('close')"
      >
        <svg class="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
          <path
            fill-rule="evenodd"
            d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z"
            clip-rule="evenodd"
          />
        </svg>
      </button>
    </div>

    <!-- Parámetros Electrotécnicos Nominales -->
    <div class="mt-4">
      <h4 class="text-xs font-bold uppercase tracking-wider text-dm-text-muted">
        Especificaciones de Ingeniería
      </h4>
      <div class="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
        <div v-for="d in nodo.datos" :key="d.etiqueta" class="rounded-lg bg-dm-surface-1/40 p-2.5">
          <span class="block text-[11px] text-dm-text-muted">{{ d.etiqueta }}</span>
          <span class="mt-0.5 block font-mono text-xs font-semibold text-dm-text-0">{{
            d.valor
          }}</span>
        </div>
      </div>
    </div>

    <!-- Telemetría en Vivo si está Asociado a un Medidor -->
    <div v-if="telemetria" class="mt-5 border-t border-dm-text-0/10 pt-4">
      <div class="flex items-center justify-between">
        <h4 class="text-xs font-bold uppercase tracking-wider text-dm-text-muted">
          Telemetría en Tiempo Real
        </h4>
        <span class="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-500">
          <span class="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
          <span>Stream Activo</span>
        </span>
      </div>

      <!-- Resumen General -->
      <div class="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
        <div class="rounded-lg border border-dm-text-0/10 bg-dm-surface-1/30 p-2.5">
          <span class="text-[10px] text-dm-text-muted">Potencia Activa</span>
          <p class="font-mono text-sm font-bold text-emerald-400">
            {{
              telemetria.potencia_activa_total_W !== null
                ? formatearPotencia(telemetria.potencia_activa_total_W)
                : '--'
            }}
          </p>
        </div>

        <div class="rounded-lg border border-dm-text-0/10 bg-dm-surface-1/30 p-2.5">
          <span class="text-[10px] text-dm-text-muted">Potencia Reactiva</span>
          <p class="font-mono text-sm font-bold text-dm-text-0">
            {{
              telemetria.potencia_reactiva_total_VAR !== null
                ? `${(telemetria.potencia_reactiva_total_VAR / 1000).toFixed(1)} kVAR`
                : '--'
            }}
          </p>
        </div>

        <div class="rounded-lg border border-dm-text-0/10 bg-dm-surface-1/30 p-2.5">
          <span class="text-[10px] text-dm-text-muted">Factor de Potencia</span>
          <p
            class="font-mono text-sm font-bold"
            :class="
              (telemetria.factor_potencia_total ?? 1) < 0.95 ? 'text-amber-400' : 'text-emerald-400'
            "
          >
            {{
              telemetria.factor_potencia_total !== null
                ? formatearFactorPotencia(telemetria.factor_potencia_total)
                : '--'
            }}
          </p>
        </div>
      </div>

      <!-- Mediciones por Fase R-S-T -->
      <div class="mt-3">
        <span class="text-[11px] font-semibold text-dm-text-0">Desglose de Fases (R-S-T)</span>
        <div class="mt-1.5 space-y-1.5">
          <div
            v-for="(fase, nombre) in {
              R: telemetria.fase_r,
              S: telemetria.fase_s,
              T: telemetria.fase_t,
            }"
            :key="nombre"
            class="flex items-center justify-between rounded-lg bg-dm-surface-1/50 px-3 py-1.5 text-xs font-mono"
          >
            <div class="flex items-center gap-2">
              <span class="font-bold text-dm-primary">Fase {{ nombre }}</span>
              <span class="text-dm-text-muted">{{
                fase.voltage_V !== null ? formatearTension(fase.voltage_V) : '--'
              }}</span>
            </div>
            <div class="flex items-center gap-3">
              <span class="text-dm-text-0">{{
                fase.current_A !== null ? formatearAmperaje(fase.current_A) : '--'
              }}</span>
              <span class="font-semibold text-emerald-400">{{
                fase.net_active_power_W !== null ? formatearPotencia(fase.net_active_power_W) : '--'
              }}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
