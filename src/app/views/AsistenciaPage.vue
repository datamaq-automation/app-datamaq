<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { useRoute } from 'vue-router'

import AsistenciaPedidosPage from '@/app/views/AsistenciaPedidosPage.vue'
import type { ContextoConversacion } from '@/core/types/asistencia'
import { useAsistenciaStore } from '@/features/asistencia/stores/asistencia'
import ConversacionView from '@/features/asistencia/views/ConversacionView.vue'
import { useAuthStore } from '@/features/auth/stores/authStore'
import { useDispositivosStore } from '@/features/telemetria/stores/dispositivos'

/** Asistencia técnica es el chat. DataMaq, y quien no tiene asistente, ven los pedidos y el formulario. */
const route = useRoute()
const auth = useAuthStore()
const store = useAsistenciaStore()
const dispositivos = useDispositivosStore()

onMounted(() => {
  if (auth.esSuperAdmin) return
  void store.consultarInicio()
  if (dispositivos.plantas.length === 0) void dispositivos.cargarPlantas()
})
const planta = computed(() => {
  const { planta: valor } = route.query
  return typeof valor === 'string' ? dispositivos.plantaPorSlugOId(valor) : undefined
})
/** El motivo no viaja: el asistente no lo recibe. Sigue en la dirección, para el formulario. */
const contexto = computed<ContextoConversacion>(() => {
  const { dispositivo } = route.query
  return {
    ...(planta.value && { planta_id: planta.value.id }),
    ...(typeof dispositivo === 'string' && dispositivo && { dispositivo_id: dispositivo }),
  }
})
const inicio = computed(() =>
  planta.value ? { name: 'planta', params: { plantaId: planta.value.slug } } : '/',
)
</script>

<template>
  <AsistenciaPedidosPage v-if="auth.esSuperAdmin || (store.inicioListo && !store.inicio)" />
  <p v-else-if="!store.inicio" role="status" class="p-4 text-sm text-dm-text-muted">Cargando…</p>
  <!-- `key`: entrar desde otra alarma con el chat abierto lo abre con ese equipo. -->
  <ConversacionView
    v-else
    :key="route.fullPath"
    :contexto="contexto"
    :volver-a="inicio"
    :pedidos="{ name: 'asistencia-pedidos', query: route.query }"
  />
</template>
