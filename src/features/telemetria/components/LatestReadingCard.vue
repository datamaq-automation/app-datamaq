<script setup lang="ts">
import type { AcumuladoEnergia, LecturaInstantanea } from '@/core/types/telemetria'
import PhaseReadingsTable from '@/features/telemetria/components/PhaseReadingsTable.vue'

defineProps<{
  instantanea: LecturaInstantanea | null
  energia?: AcumuladoEnergia | null
  fasesConTi?: string | null
}>()
</script>

<template>
  <section
    class="rounded-2xl border border-dm-text-0/10 bg-dm-surface-0/80 p-5 shadow-lg backdrop-blur"
  >
    <h2 class="mb-3 text-lg font-semibold text-dm-text-0">Última lectura</h2>
    <PhaseReadingsTable :instantanea="instantanea" :fases-con-ti="fasesConTi" />
  </section>
</template>
