<script setup lang="ts">
import { computed } from 'vue'

import type { AcumuladoEnergia, LecturaInstantanea } from '@/core/types/telemetria'
import PhaseReadingsTable from '@/features/telemetria/components/PhaseReadingsTable.vue'
import { formatearFecha } from '@/shared/utils/format'

const props = defineProps<{
  instantanea: LecturaInstantanea | null
  energia?: AcumuladoEnergia | null
  fasesConTi?: string | null
}>()

const fechaLectura = computed(() => formatearFecha(props.instantanea?.registrado_en ?? null))
</script>

<template>
  <section
    class="rounded-2xl border border-dm-text-0/10 bg-dm-surface-0/80 p-4 shadow-lg backdrop-blur sm:p-5"
  >
    <div class="mb-3 flex flex-wrap items-center justify-between gap-2">
      <h2 class="text-lg font-semibold text-dm-text-0">Última lectura</h2>
      <span
        data-test="fecha-lectura"
        class="inline-flex items-center gap-1.5 rounded-md bg-dm-surface-1/60 px-2 py-0.5 text-xs text-dm-text-muted"
        title="Fecha y hora de la última lectura registrada"
      >
        <svg
          class="h-3.5 w-3.5 opacity-70"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          stroke-width="2"
          aria-hidden="true"
        >
          <path
            stroke-linecap="round"
            stroke-linejoin="round"
            d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z"
          />
        </svg>
        <span>{{ fechaLectura }}</span>
      </span>
    </div>
    <PhaseReadingsTable :instantanea="instantanea" :fases-con-ti="fasesConTi" />
  </section>
</template>
