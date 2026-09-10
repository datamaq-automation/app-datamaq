<script setup lang="ts">
import { onMounted, watch } from 'vue'

import { useAuthStore } from '@/features/auth/stores/authStore'
import { useCargasStore } from '@/features/cargas/stores/cargas'
import CargasView from '@/features/cargas/views/CargasView.vue'
import DeviceSelector from '@/features/telemetria/components/DeviceSelector.vue'
import { useDispositivosStore } from '@/features/telemetria/stores/dispositivos'

const auth = useAuthStore()
const dispositivos = useDispositivosStore()
const cargas = useCargasStore()

onMounted(async () => {
  if (dispositivos.catalogo.length === 0) {
    await dispositivos.cargarCatalogo()
  }
  if (dispositivos.seleccionadoId) {
    await cargas.cargarTodo(dispositivos.seleccionadoId)
  }
})

watch(
  () => dispositivos.seleccionadoId,
  (nuevoId) => {
    if (nuevoId && nuevoId !== cargas.deviceId) {
      void cargas.cargarTodo(nuevoId)
    }
  },
)

function seleccionarDispositivo(id: string): void {
  dispositivos.seleccionar(id)
}
</script>

<template>
  <div class="cargas-page flex-1 overflow-y-auto">
    <div class="mx-auto max-w-7xl px-4 pt-4 sm:px-6">
      <div class="max-w-xs">
        <DeviceSelector
          :dispositivos="dispositivos.catalogo"
          :seleccionado-id="dispositivos.seleccionadoId"
          @seleccionar="seleccionarDispositivo"
        />
      </div>
    </div>
    <CargasView
      :device-id="dispositivos.seleccionadoId"
      :puede-escribir="auth.puedeEscribir"
      :es-invitado="auth.esSoloLectura"
    />
  </div>
</template>
