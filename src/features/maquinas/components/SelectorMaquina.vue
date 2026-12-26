<script setup lang="ts">
import { computed } from 'vue'
import type { Maquina } from '@/core/types/maquina'
import BaseBadge from '@/shared/ui/BaseBadge.vue'
import BaseButton from '@/shared/ui/BaseButton.vue'

const props = withDefaults(
  defineProps<{
    maquinas: Maquina[]
    seleccionadoId: string | null
    puedeEscribir?: boolean
    /** La lista no se pudo leer: no se sabe si hay máquinas. */
    sinDatos?: boolean
    /** La lista está en camino: tampoco se sabe todavía. */
    cargando?: boolean
  }>(),
  {
    puedeEscribir: false,
    sinDatos: false,
    cargando: false,
  },
)

const emit = defineEmits<{
  seleccionar: [id: string]
  crear: []
  calibrar: [maquina: Maquina]
}>()

function alCambiar(evento: Event): void {
  const objetivo = evento.target as HTMLSelectElement
  emit('seleccionar', objetivo.value)
}

const textoSinOpciones = computed(() => {
  if (props.cargando) return 'Cargando…'
  return props.sinDatos ? 'No disponible' : 'Sin máquinas'
})

const maquinaSeleccionada = computed<Maquina | null>(() => {
  return props.maquinas.find((m) => m.id === props.seleccionadoId) ?? null
})
</script>

<template>
  <div class="flex flex-col gap-2">
    <div class="flex items-center justify-between gap-2">
      <label for="selector-maquina" class="text-sm font-semibold text-dm-text-muted">
        Máquina
        <span v-if="maquinas.length > 0" class="text-xs font-normal text-dm-text-muted">
          ({{ maquinas.length }})
        </span>
      </label>
      <BaseButton
        v-if="puedeEscribir"
        tipo="button"
        variante="secundario"
        data-test="btn-nueva-maquina"
        class="py-1 text-xs"
        @click="emit('crear')"
      >
        + Nueva máquina
      </BaseButton>
    </div>

    <select
      id="selector-maquina"
      :value="seleccionadoId ?? ''"
      data-test="select-maquina"
      class="w-full rounded-xl border border-dm-border-0 bg-dm-surface-1 px-3 py-2.5 text-sm text-dm-text-0 outline-none transition-all duration-150 ease-out cursor-pointer hover:border-dm-border-1 focus:border-dm-primary focus:ring-2 focus:ring-dm-primary/50 touch-manipulation"
      @change="alCambiar"
    >
      <option v-if="maquinas.length === 0" value="" disabled>
        {{ textoSinOpciones }}
      </option>
      <option v-for="maquina in maquinas" :key="maquina.id" :value="maquina.id">
        {{ maquina.nombre }}
      </option>
    </select>

    <div
      v-if="maquinaSeleccionada && !maquinaSeleccionada.esta_calibrada"
      class="flex items-center gap-2"
    >
      <BaseBadge etiqueta="Sin calibrar" variante="peligro" />
      <button
        v-if="puedeEscribir"
        type="button"
        data-test="btn-calibrar-maquina"
        class="text-xs font-semibold text-dm-primary hover:underline cursor-pointer"
        @click="emit('calibrar', maquinaSeleccionada)"
      >
        Calibrar ahora
      </button>
    </div>
  </div>
</template>
