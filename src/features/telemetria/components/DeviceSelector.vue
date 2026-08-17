<script setup lang="ts">
import type { Dispositivo } from '@/core/types/dispositivo'

defineProps<{
  dispositivos: Dispositivo[]
  seleccionadoId: string | null
}>()

const emit = defineEmits<{ (e: 'seleccionar', id: string): void }>()

function alCambiar(evento: Event): void {
  const objetivo = evento.target as HTMLSelectElement
  emit('seleccionar', objetivo.value)
}
</script>

<template>
  <div class="flex flex-col gap-2">
    <label for="selector-dispositivo" class="text-sm font-medium text-slate-700">
      Dispositivo
    </label>
    <select
      id="selector-dispositivo"
      :value="seleccionadoId ?? ''"
      class="rounded border border-slate-300 px-3 py-2 text-sm"
      @change="alCambiar"
    >
      <option v-if="dispositivos.length === 0" value="" disabled>Sin dispositivos</option>
      <option v-for="dispositivo in dispositivos" :key="dispositivo.id" :value="dispositivo.id">
        {{ dispositivo.nombre }}
      </option>
    </select>
  </div>
</template>
