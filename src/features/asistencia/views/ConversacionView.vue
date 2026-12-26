<script setup lang="ts">
import { ref } from 'vue'
import type { RouteLocationRaw } from 'vue-router'

import type { ContextoConversacion, MotivoAsistencia } from '@/core/types/asistencia'
import CabeceraChat from '@/features/asistencia/components/CabeceraChat.vue'
import ChatAsistencia from '@/features/asistencia/components/ChatAsistencia.vue'
import MarcoChat from '@/features/asistencia/components/MarcoChat.vue'
import { useAsistenciaStore } from '@/features/asistencia/stores/asistencia'
import BaseIcono from '@/shared/ui/BaseIcono.vue'

/** El mismo chat del panel, como pantalla de «Asistencia técnica». */
const props = defineProps<{
  contexto: ContextoConversacion
  /** Por qué se viene de una alarma o de un equipo. */
  motivo?: MotivoAsistencia | null
  nombreEquipo?: string | null
  volverA: RouteLocationRaw
  pedidos: RouteLocationRaw
}>()

const store = useAsistenciaStore()
const chat = ref<InstanceType<typeof ChatAsistencia> | null>(null)
// Desde una alarma o un equipo se viene por algo nuevo: no se abre un caso anterior.
const porEquipo = props.contexto.dispositivo_id !== undefined
// Con algo a medio escribir se sigue en ese hilo: soltarlo mandaría el texto a otra conversación.
if (porEquipo || !store.borrador.trim()) store.empezarOtra()
</script>

<template>
  <MarcoChat>
    <CabeceraChat
      nivel="h1"
      :atiende="store.atiendePersona ? 'persona' : 'asistente'"
      :con-otra="store.casoId !== null"
      :pedidos="pedidos"
      @otra="chat?.empezarOtra()"
    >
      <template #volver>
        <RouterLink
          :to="volverA"
          aria-label="Volver al inicio"
          class="grid h-12 w-12 shrink-0 place-items-center text-lg text-dm-text-0"
          ><BaseIcono nombre="anterior"
        /></RouterLink>
      </template>
    </CabeceraChat>
    <ChatAsistencia
      ref="chat"
      :contexto="contexto"
      :con-casos="!porEquipo"
      :motivo="motivo"
      :nombre-equipo="nombreEquipo"
    />
  </MarcoChat>
</template>
