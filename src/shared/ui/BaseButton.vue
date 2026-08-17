<script setup lang="ts">
defineProps<{
  tipo?: 'button' | 'submit' | 'reset'
  variante?: 'primario' | 'secundario' | 'peligro'
  deshabilitado?: boolean
}>()

const CLASES: Record<string, string> = {
  primario: 'bg-blue-600 text-white hover:bg-blue-700',
  secundario: 'bg-slate-200 text-slate-800 hover:bg-slate-300',
  peligro: 'bg-red-600 text-white hover:bg-red-700',
}
</script>

<template>
  <button
    :type="tipo ?? 'button'"
    :disabled="deshabilitado ?? false"
    class="rounded px-4 py-2 text-sm font-medium transition disabled:opacity-50"
    :class="CLASES[variante ?? 'primario']"
  >
    <slot />
  </button>
</template>
