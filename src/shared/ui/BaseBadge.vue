<script setup lang="ts">
defineProps<{
  etiqueta: string
  variante?: 'primario' | 'exito' | 'peligro' | 'info' | 'neutro'
}>()

const CLASES: Record<string, string> = {
  primario: 'bg-[rgba(255,106,0,0.16)] text-dm-primary',
  exito: 'bg-dm-success/15 text-dm-success',
  peligro: 'bg-dm-danger/15 text-dm-danger',
  info: 'bg-dm-info/15 text-dm-info',
  neutro: 'bg-dm-text-0/10 text-dm-text-0',
}
</script>

<template>
  <span
    class="inline-flex items-center rounded-[6px] px-3 py-1 text-xs font-medium"
    :class="CLASES[variante ?? 'primario']"
  >
    {{ etiqueta }}
  </span>
</template>
