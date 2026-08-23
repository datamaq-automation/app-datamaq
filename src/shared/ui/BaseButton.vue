<script setup lang="ts">
defineProps<{
  tipo?: 'button' | 'submit' | 'reset'
  variante?: 'primario' | 'secundario' | 'peligro'
  deshabilitado?: boolean
}>()

const CLASES: Record<string, string> = {
  primario: 'bg-dm-primary text-dm-bg-0 hover:brightness-110 shadow-sm',
  secundario: 'border border-dm-border-0 bg-dm-surface-0/60 text-dm-text-0 hover:bg-dm-surface-1',
  peligro: 'bg-dm-danger text-white hover:brightness-110 shadow-sm',
}
</script>

<template>
  <button
    :type="tipo ?? 'button'"
    :disabled="deshabilitado ?? false"
    class="inline-flex items-center justify-center rounded-xl px-6 py-3 text-sm font-medium transition-all duration-150 ease-out cursor-pointer active:scale-[0.97] disabled:opacity-50 disabled:cursor-not-allowed disabled:active:scale-100 touch-manipulation"
    :class="CLASES[variante ?? 'primario']"
  >
    <slot />
  </button>
</template>
