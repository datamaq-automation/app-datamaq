<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'

import AsistenciaPedidosPage from '@/app/views/AsistenciaPedidosPage.vue'
import { listarDispositivos } from '@/core/services/telemetry'
import type { ContextoConversacion } from '@/core/types/asistencia'
import { esMotivo } from '@/features/asistencia/dominio/asistencia'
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
const contexto = computed<ContextoConversacion>(() => {
  const { dispositivo } = route.query
  return {
    ...(planta.value && { planta_id: planta.value.id }),
    ...(typeof dispositivo === 'string' && dispositivo && { dispositivo_id: dispositivo }),
  }
})
/** El motivo no viaja con el contexto: sirve para destacar su opción entre las del asistente. */
const motivo = computed(() => {
  const { motivo: valor } = route.query
  return typeof valor === 'string' && esMotivo(valor) ? valor : null
})
const nombreEquipo = ref<string | null>(null)
watch(
  () => contexto.value.dispositivo_id,
  async (id) => {
    nombreEquipo.value = dispositivos.catalogo.find((d) => d.id === id)?.nombre ?? null
    if (!id || nombreEquipo.value !== null || auth.esSuperAdmin) return
    try {
      const nombre = (await listarDispositivos()).find((d) => d.id === id)?.nombre
      if (nombre && id === contexto.value.dispositivo_id) nombreEquipo.value = nombre
    } catch {
      // Sin el nombre se puede consultar igual.
    }
  },
  { immediate: true },
)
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
    :motivo="motivo"
    :nombre-equipo="nombreEquipo"
    :volver-a="inicio"
    :pedidos="{ name: 'asistencia-pedidos', query: route.query }"
  />
</template>
