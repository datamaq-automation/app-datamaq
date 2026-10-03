<script setup lang="ts">
import { computed } from 'vue'
import type { NotificadorEstado } from '@/core/schemas/notificadorSchema'
import { alarmaDiagnostico } from '@/core/schemas/notificadorSchema'
import { formatearPotencia } from '@/shared/utils/format'
import BaseCard from '@/shared/ui/BaseCard.vue'
import BaseBadge from '@/shared/ui/BaseBadge.vue'
import BaseButton from '@/shared/ui/BaseButton.vue'

const props = defineProps<{
  estado: NotificadorEstado | null
  cargando?: boolean
  error?: string | null
}>()

const emit = defineEmits<{
  (e: 'desconectar-carga'): void
}>()

const diagnostico = computed(() => {
  if (!props.estado) return 'DESCONOCIDO'
  return alarmaDiagnostico(props.estado)
})

const varianteBadge = computed<'exito' | 'peligro' | 'info' | 'neutro'>(() => {
  switch (diagnostico.value) {
    case 'DISPARADO':
      return 'peligro'
    case 'ARMADO':
      return 'info'
    default:
      return 'neutro'
  }
})

function formatearFecha(fecha: Date): string {
  return fecha.toLocaleString('es-AR', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  })
}
</script>

<template>
  <BaseCard>
    <div class="flex items-center justify-between mb-4">
      <h3 class="text-lg font-semibold">Notificador Tuya</h3>
      <BaseBadge v-if="estado" :etiqueta="diagnostico" :variante="varianteBadge" />
    </div>

    <div v-if="cargando" class="text-center py-6 text-gray-500">Cargando estado...</div>

    <div v-else-if="error" class="text-center py-6 text-red-500">
      {{ error }}
    </div>

    <div v-else-if="estado" class="space-y-4">
      <div class="grid grid-cols-2 gap-4">
        <div class="flex flex-col">
          <span class="text-sm text-gray-600">Potencia Actual</span>
          <span class="text-lg font-semibold">
            {{ formatearPotencia(estado.potenciaAdquiridaW) }}
          </span>
        </div>
        <div class="flex flex-col">
          <span class="text-sm text-gray-600">Uso</span>
          <span class="text-lg font-semibold"> {{ estado.porcentajeUso.toFixed(1) }}% </span>
        </div>
      </div>

      <div class="flex flex-col">
        <span class="text-sm text-gray-600">Potencia Contratada</span>
        <span class="text-sm">
          {{ formatearPotencia(estado.potenciaContratadaW) }}
        </span>
      </div>

      <div class="flex flex-col border-t pt-3">
        <span class="text-sm text-gray-600">Último Evento</span>
        <span class="text-sm">
          {{ formatearFecha(estado.ultimoEvento) }}
        </span>
      </div>

      <BaseButton :deshabilitado="diagnostico === 'DESACTIVADO'" @click="emit('desconectar-carga')">
        Desconectar Carga
      </BaseButton>
    </div>

    <div v-else class="text-center py-6 text-gray-500">Sin datos de alarma disponibles</div>
  </BaseCard>
</template>
