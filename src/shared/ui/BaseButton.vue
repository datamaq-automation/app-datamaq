<script setup lang="ts">
defineProps<{
  tipo?: 'button' | 'submit' | 'reset'
  variante?: 'primario' | 'secundario' | 'peligro'
  deshabilitado?: boolean
}>()

const CLASES: Record<string, string> = {
  primario: 'bg-dm-primary text-dm-bg-0 hover:brightness-110 active:scale-95',
  secundario: 'border border-dm-border-0 text-dm-text-0 hover:bg-white/5',
  peligro: 'bg-dm-danger text-white hover:brightness-110',
}
</script>

<template>
  <button
    :type="tipo ?? 'button'"
    :disabled="deshabilitado ?? false"
    class="inline-flex items-center justify-center rounded-xl px-6 py-3 text-sm font-medium transition disabled:opacity-50"
    :class="CLASES[variante ?? 'primario']"
  >
    <slot />
  </button>
</template>
