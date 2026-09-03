<script setup lang="ts">
defineProps<{
  x: number
  yTop: number
  yBottom: number
  mostrarR: boolean
  yR: number
  mostrarS: boolean
  yS: number
  mostrarT: boolean
  yT: number
  mostrarTotal: boolean
  yTotal: number
}>()
</script>

<template>
  <!-- Línea vertical crosshair -->
  <line
    :x1="x"
    :y1="yTop"
    :x2="x"
    :y2="yBottom"
    stroke="currentColor"
    class="stroke-dm-text-0/40"
    stroke-width="1.5"
    stroke-dasharray="2 2"
  />

  <!-- Puntos destacados sobre las líneas visibles -->
  <circle
    v-if="mostrarR"
    :cx="x"
    :cy="yR"
    r="4.5"
    style="fill: var(--color-dm-fase-r)"
    class="stroke-dm-bg-0"
    stroke-width="2"
  />
  <circle
    v-if="mostrarS"
    :cx="x"
    :cy="yS"
    r="4.5"
    style="fill: var(--color-dm-fase-s)"
    class="stroke-dm-bg-0"
    stroke-width="2"
  />
  <circle
    v-if="mostrarT"
    :cx="x"
    :cy="yT"
    r="4.5"
    style="fill: var(--color-dm-fase-t)"
    class="stroke-dm-bg-0"
    stroke-width="2"
  />
  <circle
    v-if="mostrarTotal"
    :cx="x"
    :cy="yTotal"
    r="6"
    class="fill-dm-primary stroke-dm-bg-0"
    stroke-width="2.5"
  />
</template>
