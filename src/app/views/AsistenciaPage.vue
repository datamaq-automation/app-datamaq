<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { useRoute } from 'vue-router'

import AsistenciaView from '@/features/asistencia/views/AsistenciaView.vue'
import { esMotivo } from '@/features/asistencia/dominio/asistencia'
import { useAuthStore } from '@/features/auth/stores/authStore'
import { useDispositivosStore } from '@/features/telemetria/stores/dispositivos'

/** Asistencia técnica. `?motivo=`, `?dispositivo=` y `?planta=` cargan el contexto de donde se viene. */
const route = useRoute()
const auth = useAuthStore()
const dispositivos = useDispositivosStore()

onMounted(() => {
  if (dispositivos.plantas.length === 0) void dispositivos.cargarPlantas()
})

const texto = (clave: string) => {
  const valor = route.query[clave]
  return typeof valor === 'string' && valor !== '' ? valor : null
}
const plantaInicial = computed(() => {
  const planta = texto('planta')
  return planta ? (dispositivos.plantaPorSlugOId(planta)?.id ?? null) : null
})
const motivoInicial = computed(() => {
  const motivo = texto('motivo')
  return esMotivo(motivo) ? motivo : null
})
</script>

<template>
  <!-- `key`: entrar desde otra alarma con la pantalla abierta empieza un pedido nuevo. -->
  <AsistenciaView
    :key="route.fullPath"
    :plantas="dispositivos.plantas"
    :error-plantas="dispositivos.plantas.length === 0 ? dispositivos.error : null"
    :planta-inicial="plantaInicial"
    :dispositivo-inicial="texto('dispositivo')"
    :motivo-inicial="motivoInicial"
    :es-superadmin="auth.esSuperAdmin"
  />
</template>
