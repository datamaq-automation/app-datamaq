<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import type { ContextoConversacion } from '@/core/types/asistencia'
import { useAsistenciaStore } from '@/features/asistencia/stores/asistencia'
import ConversacionView from '@/features/asistencia/views/ConversacionView.vue'
import { useAuthStore } from '@/features/auth/stores/authStore'

const store = useAsistenciaStore()
const auth = useAuthStore()
const route = useRoute()
const router = useRouter()

const contexto = computed<ContextoConversacion>(() => {
  const { planta_id, dispositivo_id } = route.query
  return {
    ...(typeof planta_id === 'string' && { planta_id }),
    ...(typeof dispositivo_id === 'string' && { dispositivo_id }),
  }
})
onMounted(async () => {
  if (!auth.esSuperAdmin) await store.consultarInicio()
  // Sin asistente quedan el formulario y los casos.
  if (auth.esSuperAdmin || store.inicio === null) void router.replace({ name: 'asistencia' })
})
</script>

<template>
  <ConversacionView v-if="!auth.esSuperAdmin && store.inicio" :contexto="contexto" />
</template>
