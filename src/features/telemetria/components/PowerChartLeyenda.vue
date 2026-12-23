<script setup lang="ts">
import { computed } from 'vue'

const props = defineProps<{
  hayUmbrales: boolean
  esMonofasico: boolean
  tieneFaseR: boolean
  tieneFaseS: boolean
  tieneFaseT: boolean
}>()

const verTotal = defineModel<boolean>('verTotal', { required: true })
const verFaseR = defineModel<boolean>('verFaseR', { required: true })
const verFaseS = defineModel<boolean>('verFaseS', { required: true })
const verFaseT = defineModel<boolean>('verFaseT', { required: true })

const series = computed(() => [
  {
    nombre: 'Total',
    conductor: 'Potencia de las tres fases',
    punto: 'bg-dm-dato',
    visible: true,
    modelo: verTotal,
  },
  {
    nombre: 'Fase R',
    conductor: 'Conductor L1, marrón',
    punto: 'bg-dm-fase-r',
    visible: props.tieneFaseR,
    modelo: verFaseR,
  },
  {
    nombre: 'Fase S',
    conductor: 'Conductor L2, negro',
    punto: 'bg-dm-fase-s',
    visible: props.tieneFaseS,
    modelo: verFaseS,
  },
  {
    nombre: 'Fase T',
    conductor: 'Conductor L3, rojo',
    punto: 'bg-dm-fase-t',
    visible: props.tieneFaseT,
    modelo: verFaseT,
  },
])
</script>

<template>
  <div class="flex flex-wrap items-center justify-end gap-2 px-1 text-xs">
    <!-- Badge / Tooltip pedagógico de Potencia Contratada y Demanda Cuarto-Horaria -->
    <div
      v-if="hayUmbrales"
      data-test="tooltip-demanda-pedagogica"
      class="group relative mr-auto inline-flex min-h-[32px] cursor-help items-center gap-1.5 text-dm-text-muted"
      tabindex="0"
      role="note"
      aria-label="Información sobre penalización por potencia contratada"
    >
      <span>Límite contratado</span>
      <span aria-hidden="true">ⓘ</span>
      <div
        class="absolute left-0 sm:left-1/2 bottom-full mb-1.5 hidden sm:-translate-x-1/2 w-64 rounded-lg border border-dm-surface-2 bg-dm-surface-0 p-2.5 text-[11px] leading-relaxed text-dm-text-0 shadow-xl group-hover:block group-focus:block z-30 pointer-events-none"
      >
        <p class="font-semibold mb-1">Control de Demanda Cuarto-Horaria</p>
        <p class="text-dm-text-muted">
          La penalización comercial por exceso aplica sobre la potencia media integrada en bloques
          de 15 minutos (cuarto de hora), no sobre picos instantáneos breves de muestreo.
        </p>
      </div>
    </div>

    <!-- Con una sola serie no hay nada que elegir. -->
    <template v-if="!esMonofasico">
      <template v-for="serie in series" :key="serie.nombre">
        <button
          v-if="serie.visible"
          type="button"
          class="inline-flex min-h-[48px] min-w-[48px] cursor-pointer touch-manipulation items-center gap-1.5 rounded-lg px-2 font-medium transition-colors hover:bg-dm-surface-1"
          :class="
            serie.modelo.value ? 'font-semibold text-dm-text-0' : 'text-dm-text-muted line-through'
          "
          :aria-pressed="serie.modelo.value"
          :title="serie.conductor"
          @click="serie.modelo.value = !serie.modelo.value"
        >
          <span
            class="h-2.5 w-2.5 rounded-full"
            :class="serie.modelo.value ? serie.punto : 'bg-dm-text-muted/40'"
          ></span>
          {{ serie.nombre }}
        </button>
      </template>
    </template>
  </div>
</template>
