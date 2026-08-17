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
    <label for="selector-dispositivo" class="text-sm font-semibold text-dm-text-muted">
      Dispositivo
    </label>
    <select
      id="selector-dispositivo"
      :value="seleccionadoId ?? ''"
      class="rounded-xl border border-dm-border-0 bg-dm-surface-1 px-3 py-2 text-sm text-dm-text-0 outline-none transition focus:border-dm-primary focus:ring-2 focus:ring-dm-primary/50"
      @change="alCambiar"
    >
      <option v-if="dispositivos.length === 0" value="" disabled>Sin dispositivos</option>
      <option v-for="dispositivo in dispositivos" :key="dispositivo.id" :value="dispositivo.id">
        {{ dispositivo.nombre }}
      </option>
    </select>
  </div>
</template>
