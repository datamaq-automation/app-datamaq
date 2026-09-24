<script setup lang="ts">
import { computed } from 'vue'

import {
  puedeAvanzar,
  puedeRetroceder,
  type DireccionDesplazamiento,
} from '@/features/telemetria/dominio/navegacionTemporal'

/**
 * Controles de posición de la ventana del gráfico de potencia (◀ ▶ "Ahora") e indicador de modo.
 * Separados del selector de ancho: el ancho elige *cuánto* se mira, esto elige *cuándo*.
 */
const props = defineProps<{
  hasta: Date | null
  rangoHoras: number
  /** Corte de retención informado por el backend (`X-Datos-Desde`); `null` = sin corte. */
  datosDesde: Date | null
}>()

const emit = defineEmits<{
  (e: 'desplazar', direccion: DireccionDesplazamiento): void
  (e: 'volverAhora'): void
}>()

const enVivo = computed(() => props.hasta === null)
const retrocederHabilitado = computed(() =>
  puedeRetroceder(props.hasta, props.rangoHoras, props.datosDesde, Date.now()),
)
const avanzarHabilitado = computed(() => puedeAvanzar(props.hasta))

function desplazar(direccion: DireccionDesplazamiento): void {
  const habilitado = direccion === 'anterior' ? retrocederHabilitado : avanzarHabilitado
  if (habilitado.value) emit('desplazar', direccion)
}

const claseFlecha =
  'rounded-md px-2.5 py-1.5 sm:py-1 min-h-[40px] sm:min-h-0 min-w-[40px] sm:min-w-0 text-xs font-bold transition-all duration-150 ease-out flex items-center justify-center touch-manipulation text-dm-text-muted enabled:hover:text-dm-text-0 enabled:active:scale-95 enabled:cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed'
</script>

<template>
  <div class="flex flex-wrap items-center gap-2">
    <span
      data-test="indicador-modo"
      role="status"
      class="inline-flex items-center gap-1.5 rounded-lg border px-2 py-1 text-[10px] font-bold uppercase tracking-wide"
      :class="
        enVivo
          ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-500'
          : 'border-dm-warning/40 bg-dm-warning/15 text-dm-warning'
      "
    >
      <span aria-hidden="true">{{ enVivo ? '●' : '⏸' }}</span>
      {{ enVivo ? 'En vivo' : 'Histórico' }}
    </span>

    <div
      class="inline-flex items-center rounded-lg border border-dm-text-0/10 bg-dm-surface-1/60 p-0.5"
    >
      <button
        data-test="btn-periodo-anterior"
        type="button"
        aria-label="Período anterior"
        :title="
          retrocederHabilitado
            ? 'Período anterior'
            : 'No hay datos anteriores (límite de retención)'
        "
        :disabled="!retrocederHabilitado"
        :class="claseFlecha"
        @click="desplazar('anterior')"
      >
        <span aria-hidden="true">◀</span>
      </button>
      <button
        data-test="btn-periodo-siguiente"
        type="button"
        aria-label="Período siguiente"
        :title="avanzarHabilitado ? 'Período siguiente' : 'Ya estás viendo el presente'"
        :disabled="!avanzarHabilitado"
        :class="claseFlecha"
        @click="desplazar('siguiente')"
      >
        <span aria-hidden="true">▶</span>
      </button>
    </div>

    <button
      v-if="!enVivo"
      data-test="btn-volver-ahora"
      type="button"
      class="rounded-lg border border-dm-primary/40 bg-dm-primary/15 px-2.5 py-1.5 sm:py-1 min-h-[40px] sm:min-h-0 text-xs font-semibold text-dm-primary transition-all duration-150 ease-out hover:bg-dm-primary/25 active:scale-95 cursor-pointer touch-manipulation"
      @click="emit('volverAhora')"
    >
      Ahora
    </button>
  </div>
</template>
