<script setup lang="ts">
import { computed } from 'vue'

import type { AcumuladoEnergia, LecturaInstantanea } from '@/core/types/telemetria'
import {
  formatearEnergia,
  formatearFactorPotencia,
  formatearPotencia,
} from '@/shared/utils/format'

const props = defineProps<{
  instantanea: LecturaInstantanea | null
  energia: AcumuladoEnergia | null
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
  <section class="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
    <h2 class="mb-2 text-lg font-semibold text-slate-800">Última lectura</h2>
    <dl class="grid grid-cols-3 gap-4 text-center">
      <div>
        <dt class="text-xs uppercase text-slate-500">Potencia activa</dt>
        <dd data-test="potencia" class="text-xl font-bold text-slate-900">{{ potenciaActiva }}</dd>
      </div>
      <div>
        <dt class="text-xs uppercase text-slate-500">Factor de potencia</dt>
        <dd data-test="factor" class="text-xl font-bold text-slate-900">{{ factorPotencia }}</dd>
      </div>
      <div>
        <dt class="text-xs uppercase text-slate-500">Energía neta</dt>
        <dd data-test="energia" class="text-xl font-bold text-slate-900">{{ energiaNeta }}</dd>
      </div>
    </dl>
  </section>
</template>
