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

function formatoDispositivo(d: Dispositivo): string {
  const partes = [d.nombre]
  if (d.device_uid) {
    partes.push(`(${d.device_uid}${d.modelo ? ' · ' + d.modelo : ''})`)
  }
  return partes.join(' ')
}
</script>

<template>
  <div class="flex flex-col gap-2">
    <label for="selector-dispositivo" class="text-sm font-semibold text-dm-text-muted">
      Dispositivo
      <span v-if="dispositivos.length > 0" class="text-xs font-normal text-dm-text-muted/70">
        ({{ dispositivos.length }})
      </span>
    </label>
    <select
      id="selector-dispositivo"
      :value="seleccionadoId ?? ''"
      class="w-full rounded-xl border border-dm-border-0 bg-dm-surface-1 px-3 py-2.5 text-sm text-dm-text-0 outline-none transition-all duration-150 ease-out cursor-pointer hover:border-dm-border-1 focus:border-dm-primary focus:ring-2 focus:ring-dm-primary/50 touch-manipulation"
      @change="alCambiar"
    >
      <option v-if="dispositivos.length === 0" value="" disabled>Sin dispositivos</option>
      <option v-for="dispositivo in dispositivos" :key="dispositivo.id" :value="dispositivo.id">
        {{ formatoDispositivo(dispositivo) }}
      </option>
    </select>
  </div>
</template>
