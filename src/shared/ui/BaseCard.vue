<script setup lang="ts">
defineProps<{
  titulo?: string
}>()
</script>

<template>
  <section
    class="flex h-full min-h-0 flex-col rounded-[12px] border border-dm-border-0 bg-dm-surface-0 p-6 shadow-sm backdrop-blur"
  >
    <h2 v-if="titulo" class="mb-2 text-lg font-semibold text-dm-text-0">
      {{ titulo }}
    </h2>
    <div class="flex min-h-0 flex-col">
      <slot />
    </div>
  </section>
</template>
