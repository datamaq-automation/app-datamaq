<script setup lang="ts">
defineProps<{
  etiqueta: string
  variante?: 'exito' | 'peligro' | 'info' | 'neutro'
}>()

const CLASES: Record<string, string> = {
  exito: 'bg-green-100 text-green-800',
  peligro: 'bg-red-100 text-red-800',
  info: 'bg-blue-100 text-blue-800',
  neutro: 'bg-slate-100 text-slate-700',
}
</script>

<template>
  <span
    class="inline-flex items-center rounded-full px-2 py-1 text-xs font-medium"
    :class="CLASES[variante ?? 'neutro']"
  >
    {{ etiqueta }}
  </span>
</template>
