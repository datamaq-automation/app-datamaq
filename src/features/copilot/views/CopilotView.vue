<script setup lang="ts">
import CopilotChat from '@/features/copilot/components/CopilotChat.vue'
</script>

<template>
  <div class="p-4 md:p-6 max-w-4xl mx-auto flex flex-col gap-4">
    <header class="flex flex-col gap-1">
      <h1 class="text-2xl font-bold text-dm-text-0">Asistencia y Soporte Técnico</h1>
      <p class="text-sm text-dm-text-1">
        Canal directo de atención post-venta y asistencia con Inteligencia Artificial.
      </p>
    </header>

    <main class="bg-dm-surface-0 border border-dm-text-0/10 rounded-2xl p-4 md:p-6 shadow-sm">
      <CopilotChat />
    </main>
  </div>
</template>
