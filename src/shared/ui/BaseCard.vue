<script setup lang="ts">
defineProps<{
  titulo?: string
}>()
</script>

<template>
  <section class="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
    <h2 v-if="titulo" class="mb-2 text-lg font-semibold text-slate-800">
      {{ titulo }}
    </h2>
    <slot />
  </section>
</template>
