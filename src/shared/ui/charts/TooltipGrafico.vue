<script setup lang="ts">
import type { StyleValue } from 'vue'

withDefaults(
  defineProps<{
    visible: boolean
    estiloPosicion: StyleValue
    claseTooltip?: string
  }>(),
  {
    claseTooltip: '',
  },
)
</script>

<template>
  <div
    v-if="visible"
    :class="[
      'pointer-events-none absolute z-20 rounded-xl border border-dm-border-0 bg-dm-surface-0/95 p-3 text-xs shadow-2xl backdrop-blur transition-transform duration-75',
      claseTooltip,
    ]"
    :style="estiloPosicion"
  >
    <slot />
  </div>
</template>
