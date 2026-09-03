<script setup lang="ts">
import { computed, ref } from 'vue'

import type { Alerta } from '@/core/types/alerta'
import { esAdvertencia, esCritica } from '@/features/telemetria/dominio/alerta'
import AlertaItem from '@/features/telemetria/components/AlertaItem.vue'

const props = defineProps<{
  alertas: Alerta[]
}>()

const emit = defineEmits<{ (e: 'resolver', id: number): void }>()

const filtroEstado = ref<'activas' | 'resueltas' | 'todas'>('activas')

const alertasCriticasAbiertas = computed(() => {
  return props.alertas.filter((a) => !a.esta_resuelta && esCritica(a.severidad))
})

const alertasAdvertenciasAbiertas = computed(() => {
  return props.alertas.filter((a) => !a.esta_resuelta && esAdvertencia(a.severidad))
})

const totalAbiertas = computed(() => {
  return props.alertas.filter((a) => !a.esta_resuelta).length
})

const totalResueltas = computed(() => {
  return props.alertas.filter((a) => a.esta_resuelta).length
})

const alertasFiltradas = computed(() => {
  if (filtroEstado.value === 'activas') {
    return props.alertas.filter((a) => !a.esta_resuelta)
  }
  if (filtroEstado.value === 'resueltas') {
    return props.alertas.filter((a) => a.esta_resuelta)
  }
  return props.alertas
})

function resolver(id: number): void {
  emit('resolver', id)
}
</script>

<template>
  <section
    class="flex flex-col gap-3 rounded-2xl border border-dm-text-0/10 bg-dm-surface-0/80 p-4 sm:p-5 shadow-lg backdrop-blur"
  >
    <!-- Cabecera del Panel con Título y Badges de Estado -->
    <div
      class="flex flex-wrap items-center justify-between gap-2 border-b border-dm-text-0/10 pb-3"
    >
      <div class="flex items-center gap-2.5">
        <h2 class="text-base font-bold text-dm-text-0 sm:text-lg">Alertas de Red</h2>

        <!-- Badges de Estado Electrotécnico -->
        <div class="flex items-center gap-1.5 text-xs">
          <span
            v-if="alertasCriticasAbiertas.length > 0"
            data-test="contador-criticas"
            class="rounded-full bg-dm-danger/20 px-2 py-0.5 text-[11px] font-bold text-dm-danger animate-pulse"
          >
            {{ alertasCriticasAbiertas.length }}
            {{ alertasCriticasAbiertas.length === 1 ? 'Crítica' : 'Críticas' }}
          </span>

          <span
            v-if="alertasAdvertenciasAbiertas.length > 0"
            data-test="contador-advertencias"
            class="rounded-full bg-dm-warning/20 px-2 py-0.5 text-[11px] font-bold text-dm-warning"
          >
            {{ alertasAdvertenciasAbiertas.length }}
            {{ alertasAdvertenciasAbiertas.length === 1 ? 'Advertencia' : 'Advertencias' }}
          </span>

          <span
            v-if="totalAbiertas === 0"
            data-test="contador-normal"
            class="inline-flex items-center gap-1 rounded-full bg-dm-success/15 px-2 py-0.5 text-[11px] font-semibold text-dm-success"
          >
            <span class="h-1.5 w-1.5 rounded-full bg-dm-success"></span>
            Sistema Normal
          </span>
        </div>
      </div>

      <!-- Selector de Pestañas / Filtro de Estado -->
      <div
        class="inline-flex items-center rounded-lg border border-dm-text-0/10 bg-dm-surface-1/60 p-0.5 text-xs"
      >
        <button
          data-test="tab-activas"
          type="button"
          class="rounded-md px-2.5 py-1 font-medium transition-all duration-150 ease-out active:scale-95 cursor-pointer touch-manipulation"
          :class="
            filtroEstado === 'activas'
              ? 'bg-dm-primary/20 text-dm-primary font-bold shadow-sm'
              : 'text-dm-text-muted hover:text-dm-text-0'
          "
          @click="filtroEstado = 'activas'"
        >
          Activas ({{ totalAbiertas }})
        </button>
        <button
          data-test="tab-resueltas"
          type="button"
          class="rounded-md px-2.5 py-1 font-medium transition-all duration-150 ease-out active:scale-95 cursor-pointer touch-manipulation"
          :class="
            filtroEstado === 'resueltas'
              ? 'bg-dm-primary/20 text-dm-primary font-bold shadow-sm'
              : 'text-dm-text-muted hover:text-dm-text-0'
          "
          @click="filtroEstado = 'resueltas'"
        >
          Resueltas ({{ totalResueltas }})
        </button>
        <button
          data-test="tab-todas"
          type="button"
          class="rounded-md px-2.5 py-1 font-medium transition-all duration-150 ease-out active:scale-95 cursor-pointer touch-manipulation"
          :class="
            filtroEstado === 'todas'
              ? 'bg-dm-primary/20 text-dm-primary font-bold shadow-sm'
              : 'text-dm-text-muted hover:text-dm-text-0'
          "
          @click="filtroEstado = 'todas'"
        >
          Todas ({{ alertas.length }})
        </button>
      </div>
    </div>

    <!-- Lista de Alertas -->
    <div v-if="alertasFiltradas.length === 0" class="py-6 text-center text-sm text-dm-text-muted">
      {{
        filtroEstado === 'activas'
          ? 'Sin alertas activas'
          : filtroEstado === 'resueltas'
            ? 'Sin alertas resueltas en el historial'
            : 'Sin alertas registradas'
      }}
    </div>

    <ul v-else class="flex flex-col gap-2.5 max-h-96 overflow-y-auto pr-1">
      <AlertaItem
        v-for="alerta in alertasFiltradas"
        :key="alerta.id"
        :alerta="alerta"
        @resolver="resolver"
      />
    </ul>
  </section>
</template>
