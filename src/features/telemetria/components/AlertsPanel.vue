<script setup lang="ts">
import type { Alerta } from '@/core/types/alerta'

defineProps<{
  alertas: Alerta[]
}>()

const emit = defineEmits<{ (e: 'resolver', id: number): void }>()

function resolver(id: number): void {
  emit('resolver', id)
}

function esCritica(severidad: string): boolean {
  const s = severidad.toLowerCase()
  return s === 'critical' || s === 'critica' || s === 'alta'
}

function esAdvertencia(severidad: string): boolean {
  const s = severidad.toLowerCase()
  return s === 'warning' || s === 'advertencia' || s === 'media'
}
</script>

<template>
  <section
    class="rounded-2xl border border-dm-text-0/10 bg-dm-surface-0/80 p-5 shadow-lg backdrop-blur"
  >
    <h2 class="mb-2 text-lg font-semibold text-dm-text-0">Alertas</h2>
    <p v-if="alertas.length === 0" class="text-sm text-dm-text-muted">Sin alertas</p>
    <ul v-else class="flex flex-col gap-2">
      <li
        v-for="alerta in alertas"
        :key="alerta.id"
        class="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-dm-text-0/10 px-3 py-2 sm:flex-nowrap sm:gap-3"
        :class="{
          'border-dm-danger/30 bg-dm-danger/5': esCritica(alerta.severidad),
          'border-dm-warning/30 bg-dm-warning/5': esAdvertencia(alerta.severidad),
        }"
      >
        <div class="flex items-center gap-2">
          <span
            class="rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider"
            :class="{
              'bg-dm-danger/20 text-dm-danger': esCritica(alerta.severidad),
              'bg-dm-warning/20 text-dm-warning': esAdvertencia(alerta.severidad),
              'bg-dm-text-muted/20 text-dm-text-muted':
                !esCritica(alerta.severidad) && !esAdvertencia(alerta.severidad),
            }"
          >
            {{ alerta.tipo_alerta.replace(/_/g, ' ') }}
          </span>
          <span class="text-sm text-dm-text-0">{{ alerta.mensaje }}</span>
        </div>

        <button
          v-if="!alerta.esta_resuelta"
          type="button"
          class="shrink-0 rounded-md bg-dm-danger/15 px-3 py-1 text-xs font-medium text-dm-danger hover:bg-dm-danger/25"
          @click="resolver(alerta.id)"
        >
          Resolver
        </button>
      </li>
    </ul>
  </section>
</template>
