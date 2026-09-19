<script setup lang="ts">
import { computed } from 'vue'

import type { NodoResumen } from '@/core/types/plantaUnifilar'
import {
  formatearFactorPotencia,
  formatearPotencia,
  formatearPotenciaReactiva,
} from '@/shared/utils/format'

const props = defineProps<{
  resumen: NodoResumen | null
  nombreNodo: string
  cargando?: boolean
  error?: string | null
}>()

const potenciaActiva = computed(() =>
  formatearPotencia(props.resumen?.potencia_activa_total_w ?? null),
)
const potenciaReactiva = computed(() =>
  formatearPotenciaReactiva(props.resumen?.potencia_reactiva_total_var ?? null),
)
const cosPhiAgregado = computed(() =>
  formatearFactorPotencia(props.resumen?.factor_desplazamiento_total ?? null),
)
const cantidadDispositivos = computed(() => props.resumen?.dispositivos_ids.length ?? 0)
const dispositivosSinDato = computed(() => props.resumen?.dispositivos_sin_dato.length ?? 0)
</script>

<template>
  <div class="rounded-2xl border border-dm-text-0/10 bg-dm-surface-0/80 p-4 shadow-lg sm:p-5">
    <div class="mb-3 flex flex-wrap items-center justify-between gap-2">
      <h2 class="text-lg font-semibold text-dm-text-0">
        Telemetría agregada · <span data-test="nombre-nodo">{{ nombreNodo }}</span>
      </h2>
      <span
        data-test="badge-cantidad-dispositivos"
        class="inline-flex items-center rounded-md bg-dm-surface-1/60 px-2 py-0.5 text-xs text-dm-text-muted"
      >
        {{ cantidadDispositivos }} dispositivo{{ cantidadDispositivos === 1 ? '' : 's' }}
      </span>
    </div>

    <div
      v-if="error"
      data-test="error-resumen-nodo"
      role="alert"
      class="mb-3 rounded-lg border border-dm-danger/30 bg-dm-danger/10 px-3 py-2 text-xs text-dm-danger"
    >
      ⚠️ {{ error }}
    </div>

    <div
      v-else-if="cargando"
      data-test="cargando-resumen-nodo"
      role="status"
      class="mb-3 h-9 animate-pulse rounded-lg bg-dm-surface-1/60"
    >
      <span class="sr-only">Cargando telemetría del nodo…</span>
    </div>

    <p
      v-if="!error && dispositivosSinDato > 0"
      data-test="aviso-dispositivos-sin-dato"
      role="alert"
      class="mb-3 rounded-lg border border-dm-warning/30 bg-dm-warning/10 px-3 py-2 text-xs text-dm-warning"
    >
      ⚠️ {{ dispositivosSinDato }} de {{ cantidadDispositivos }} dispositivos de este nodo no
      reportaron dato reciente — el agregado no los incluye mientras tanto.
    </p>

    <div class="grid grid-cols-2 gap-3 sm:grid-cols-3">
      <div class="rounded-xl bg-dm-surface-1/60 p-3">
        <span class="text-[11px] font-semibold text-dm-text-muted">Potencia Activa Total</span>
        <div
          data-test="kpi-potencia-activa-nodo"
          class="mt-1 text-lg font-extrabold text-dm-text-0"
        >
          {{ potenciaActiva }}
        </div>
      </div>
      <div class="rounded-xl bg-dm-surface-1/60 p-3">
        <span class="text-[11px] font-semibold text-dm-text-muted">Potencia Reactiva Total</span>
        <div
          data-test="kpi-potencia-reactiva-nodo"
          class="mt-1 text-lg font-extrabold text-dm-text-0"
        >
          {{ potenciaReactiva }}
        </div>
      </div>
      <div class="rounded-xl bg-dm-surface-1/60 p-3">
        <span
          class="text-[11px] font-semibold text-dm-text-muted"
          title="cos φ recompuesto a partir de la potencia activa y reactiva sumadas de todos los dispositivos del nodo. No es el Factor de Potencia de ningún equipo individual, no incluye distorsión armónica y no aplica a la penalización tarifaria por reactiva (esa se evalúa por dispositivo)."
        >
          cos φ agregado ⓘ
        </span>
        <div data-test="kpi-cos-phi-agregado" class="mt-1 text-lg font-extrabold text-dm-text-0">
          {{ cosPhiAgregado }}
        </div>
      </div>
    </div>
  </div>
</template>
