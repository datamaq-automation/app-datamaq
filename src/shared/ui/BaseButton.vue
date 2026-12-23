<script setup lang="ts">
defineProps<{
  tipo?: 'button' | 'submit' | 'reset'
  variante?: 'primario' | 'secundario' | 'peligro'
  deshabilitado?: boolean
}>()

const CLASES: Record<string, string> = {
  primario:
    'bg-dm-primary text-dm-on-primary hover:bg-dm-primary-hover active:bg-dm-primary shadow-sm',
  secundario: 'border border-dm-primary bg-transparent text-dm-primary hover:bg-dm-primary/10',
  peligro: 'bg-dm-danger text-white hover:brightness-110 active:brightness-95 shadow-sm',
}
</script>

<template>
  <button
    :type="tipo ?? 'button'"
    :disabled="deshabilitado ?? false"
    class="inline-flex items-center justify-center rounded-lg px-6 py-3 text-base font-semibold transition-all duration-150 ease-out cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed touch-manipulation"
    :class="CLASES[variante ?? 'primario']"
  >
    <slot />
  </button>
</template>
