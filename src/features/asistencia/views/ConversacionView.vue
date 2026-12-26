<script setup lang="ts">
import type { ContextoConversacion } from '@/core/types/asistencia'
import CabeceraChat from '@/features/asistencia/components/CabeceraChat.vue'
import ChatAsistencia from '@/features/asistencia/components/ChatAsistencia.vue'
import MarcoChat from '@/features/asistencia/components/MarcoChat.vue'
import { useAsistenciaStore } from '@/features/asistencia/stores/asistencia'
import BaseIcono from '@/shared/ui/BaseIcono.vue'

/** El mismo chat del panel de escritorio, en una pantalla propia para el teléfono. */
defineProps<{ contexto: ContextoConversacion }>()

// Los casos están en la lista de «Asistencia técnica»: acá se entra a hablar con el asistente.
const store = useAsistenciaStore()
store.empezarOtra()
</script>

<template>
  <MarcoChat>
    <CabeceraChat nivel="h1" :atiende="store.atiendePersona ? 'persona' : 'asistente'">
      <template #volver>
        <RouterLink
          :to="{ name: 'asistencia' }"
          aria-label="Volver a Asistencia técnica"
          class="grid h-12 w-12 shrink-0 place-items-center text-lg text-dm-text-0"
          ><BaseIcono nombre="anterior"
        /></RouterLink>
      </template>
    </CabeceraChat>
    <ChatAsistencia :contexto="contexto" :con-casos="false" />
  </MarcoChat>
</template>
