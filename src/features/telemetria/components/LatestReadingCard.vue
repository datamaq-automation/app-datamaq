<script setup lang="ts">
import { computed } from 'vue'

import type { AcumuladoEnergia, LecturaInstantanea } from '@/core/types/telemetria'
import PhaseReadingsTable from '@/features/telemetria/components/PhaseReadingsTable.vue'
import { formatearEnergia, formatearFactorPotencia, formatearPotencia } from '@/shared/utils/format'

const props = defineProps<{
  instantanea: LecturaInstantanea | null
  energia: AcumuladoEnergia | null
  fasesConTi?: string | null
}>()

const potenciaActiva = computed(() =>
  formatearPotencia(props.instantanea?.potencia_activa_total_W ?? null),
)
const factorPotencia = computed(() =>
  formatearFactorPotencia(props.instantanea?.factor_potencia_total ?? null),
)
const energiaNeta = computed(() => formatearEnergia(props.energia?.net_active_energy_kwh ?? null))
</script>

<template>
  <section
    class="rounded-2xl border border-dm-text-0/10 bg-dm-surface-0/80 p-5 shadow-lg backdrop-blur"
  >
    <h2 class="mb-2 text-lg font-semibold text-dm-text-0">Última lectura</h2>
    <dl class="grid grid-cols-1 gap-3 text-center sm:grid-cols-3 sm:gap-4">
      <div>
        <dt class="text-xs uppercase text-dm-text-muted">Potencia activa</dt>
        <dd data-test="potencia" class="text-xl font-bold text-dm-text-0">{{ potenciaActiva }}</dd>
      </div>
      <div>
        <dt class="text-xs uppercase text-dm-text-muted">Factor de potencia</dt>
        <dd data-test="factor" class="text-xl font-bold text-dm-text-0">{{ factorPotencia }}</dd>
      </div>
      <div>
        <dt class="text-xs uppercase text-dm-text-muted">Energía neta</dt>
        <dd data-test="energia" class="text-xl font-bold text-dm-text-0">{{ energiaNeta }}</dd>
      </div>
    </dl>

    <PhaseReadingsTable :instantanea="instantanea" :fases-con-ti="fasesConTi" />
  </section>
</template>
