<script setup lang="ts">
defineProps<{
  titulo?: string
}>()
</script>

<template>
  <section
    class="flex flex-1 min-h-0 flex-col rounded-2xl border border-dm-text-0/10 bg-dm-surface-0/80 p-4 shadow-lg backdrop-blur sm:p-5"
  >
    <h2 v-if="titulo" class="mb-2 text-lg font-semibold text-dm-text-0">
      {{ titulo }}
    </h2>
    <div class="flex min-h-0 flex-col">
      <slot />
    </div>
  </section>
</template>
