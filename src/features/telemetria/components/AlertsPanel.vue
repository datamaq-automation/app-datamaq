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
  <section
    class="rounded-2xl border border-dm-text-0/10 bg-dm-surface-0/80 p-5 shadow-lg backdrop-blur"
  >
    <h2 class="mb-2 text-lg font-semibold text-dm-text-0">Alertas</h2>
    <p v-if="alertas.length === 0" class="text-sm text-dm-text-muted">Sin alertas</p>
    <ul v-else class="flex flex-col gap-2">
      <li
        v-for="alerta in alertas"
        :key="alerta.id"
        class="flex items-center justify-between rounded-lg border border-dm-text-0/10 px-3 py-2"
      >
        <span class="text-sm text-dm-text-0">{{ alerta.mensaje }}</span>
        <button
          v-if="!alerta.esta_resuelta"
          type="button"
          class="rounded-md bg-dm-danger/15 px-3 py-1 text-xs font-medium text-dm-danger hover:bg-dm-danger/25"
          @click="resolver(alerta.id)"
        >
          Resolver
        </button>
      </li>
    </ul>
  </section>
</template>
