<script setup lang="ts">
import type { Planta } from '@/core/types/planta'

interface SelectorPlantaProps {
  plantas: Planta[]
  plantaActivaId: string | null
  /** Distingue el `id` del `<select>` cuando conviven dos instancias en el DOM (desktop + móvil). */
  idSelect?: string
}

withDefaults(defineProps<SelectorPlantaProps>(), { idSelect: 'selector-planta' })

const emit = defineEmits<{ (e: 'seleccionar', id: string): void }>()

function alCambiar(evento: Event): void {
  const objetivo = evento.target as HTMLSelectElement
  emit('seleccionar', objetivo.value)
}
</script>

<template>
  <div class="flex items-center gap-2">
    <label :for="idSelect" class="text-sm font-semibold text-dm-text-muted"> Planta </label>
    <select
      :id="idSelect"
      :value="plantaActivaId ?? ''"
      class="rounded-xl border border-dm-border-0 bg-dm-surface-1 px-3 py-2 min-h-[48px] min-w-[48px] text-sm text-dm-text-0 outline-none transition-all duration-150 ease-out cursor-pointer hover:border-dm-border-1 focus:border-dm-primary focus:ring-2 focus:ring-dm-primary/50 touch-manipulation"
      @change="alCambiar"
    >
      <option v-if="plantas.length === 0" value="" disabled>Sin plantas</option>
      <option v-for="planta in plantas" :key="planta.id" :value="planta.slug">
        {{ planta.nombre }}
      </option>
    </select>
  </div>
</template>
