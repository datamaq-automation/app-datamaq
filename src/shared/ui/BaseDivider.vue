<script setup lang="ts">
defineProps<{
  orientacion?: 'horizontal' | 'vertical'
}>()
</script>

<template>
  <div
    v-if="orientacion === 'vertical'"
    class="w-px bg-dm-border-0 my-4"
    role="separator"
    aria-orientation="vertical"
  />
  <div v-else class="h-px bg-dm-border-0 my-4" role="separator" aria-orientation="horizontal" />
</template>
