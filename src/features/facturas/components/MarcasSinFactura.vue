<script setup lang="ts">
// Rotula "s/f" (sin factura) el slot de un período sin el documento que el gráfico representa: un
// slot vacío sin rótulo se lee como "0", y lo que falta es la factura, no la magnitud.
defineProps<{
  marcas: { x: number; periodo: string }[]
  yBase: number
  tipo: 'energía' | 'potencia'
}>()
</script>

<template>
  <g
    v-for="marca in marcas"
    :key="marca.periodo"
    data-testid="marca-sin-factura"
    class="cursor-help"
  >
    <title>Sin factura de {{ tipo }} cargada ({{ marca.periodo }})</title>
    <text
      :x="marca.x.toFixed(1)"
      :y="yBase - 6"
      text-anchor="middle"
      font-size="10"
      class="fill-dm-text-muted select-none"
    >
      s/f
    </text>
  </g>
</template>
