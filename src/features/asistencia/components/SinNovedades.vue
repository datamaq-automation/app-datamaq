<script setup lang="ts">
defineEmits<{ reintentar: [] }>()
</script>

<template>
  <div role="status" data-test="sin-novedades" class="mb-6">
    <p>No pudimos buscar respuestas nuevas. Lo que ves puede estar desactualizado.</p>
    <button
      type="button"
      class="min-h-[48px] cursor-pointer font-semibold underline underline-offset-4"
      @click="$emit('reintentar')"
    >
      Buscar de nuevo
    </button>
  </div>
</template>
