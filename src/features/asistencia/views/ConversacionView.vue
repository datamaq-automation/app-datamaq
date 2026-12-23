<script setup lang="ts">
import type { ContextoConversacion } from '@/core/types/asistencia'
import ChatAsistencia from '@/features/asistencia/components/ChatAsistencia.vue'
import EnlaceWhatsapp from '@/features/asistencia/components/EnlaceWhatsapp.vue'
import { useAsistenciaStore } from '@/features/asistencia/stores/asistencia'

/** El mismo chat del panel de escritorio, en una pantalla propia para el teléfono. */
defineProps<{ contexto: ContextoConversacion }>()

// Los casos están en la lista de «Asistencia técnica»: acá se entra a hablar con el asistente.
useAsistenciaStore().empezarOtra()
</script>

<template>
  <div class="mx-auto max-w-2xl p-3 text-sm text-dm-text-0 sm:p-4">
    <RouterLink
      :to="{ name: 'asistencia' }"
      class="inline-flex min-h-[48px] items-center font-semibold text-dm-text-0 underline underline-offset-4"
      >Volver a Asistencia técnica</RouterLink
    >
    <h1 class="mb-3 text-lg font-semibold sm:text-xl">Asistente automático</h1>
    <ChatAsistencia :contexto="contexto" :con-casos="false" />
    <EnlaceWhatsapp />
  </div>
</template>
