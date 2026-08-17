<script setup lang="ts">
defineProps<{
  titulo?: string
}>()
</script>

<template>
  <section
    class="rounded-2xl border border-dm-text-0/10 bg-dm-surface-0/80 p-5 shadow-lg backdrop-blur"
  >
    <h2 v-if="titulo" class="mb-2 text-lg font-semibold text-dm-text-0">
      {{ titulo }}
    </h2>
    <slot />
  </section>
</template>
