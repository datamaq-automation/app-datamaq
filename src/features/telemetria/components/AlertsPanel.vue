<script setup lang="ts">
import type { Alerta } from '@/core/types/alerta'

defineProps<{
  alertas: Alerta[]
}>()

const emit = defineEmits<{ (e: 'resolver', id: number): void }>()

function resolver(id: number): void {
  emit('resolver', id)
}
</script>

<template>
  <section class="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
    <h2 class="mb-2 text-lg font-semibold text-slate-800">Alertas</h2>
    <p v-if="alertas.length === 0" class="text-sm text-slate-500">Sin alertas</p>
    <ul v-else class="flex flex-col gap-2">
      <li
        v-for="alerta in alertas"
        :key="alerta.id"
        class="flex items-center justify-between rounded border border-slate-200 px-3 py-2"
      >
        <span class="text-sm text-slate-700">{{ alerta.mensaje }}</span>
        <button
          v-if="!alerta.esta_resuelta"
          type="button"
          class="rounded bg-red-50 px-3 py-1 text-xs font-medium text-red-700 hover:bg-red-100"
          @click="resolver(alerta.id)"
        >
          Resolver
        </button>
      </li>
    </ul>
  </section>
</template>
