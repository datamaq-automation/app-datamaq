<script setup lang="ts">
import { onMounted, watch } from 'vue'

import { useAuthStore } from '@/features/auth/stores/authStore'
import { useCargasStore } from '@/features/cargas/stores/cargas'
import CargasView from '@/features/cargas/views/CargasView.vue'
import DeviceSelector from '@/features/telemetria/components/DeviceSelector.vue'
import SelectorJerarquicoDispositivo from '@/features/telemetria/components/SelectorJerarquicoDispositivo.vue'
import { useDispositivosStore } from '@/features/telemetria/stores/dispositivos'
import { useJerarquiaDispositivosStore } from '@/features/telemetria/stores/jerarquiaDispositivos'

const auth = useAuthStore()
const dispositivos = useDispositivosStore()
const cargas = useCargasStore()
const jerarquia = useJerarquiaDispositivosStore()

onMounted(async () => {
  if (dispositivos.catalogo.length === 0) {
    await dispositivos.cargarCatalogo()
  }
  if (dispositivos.seleccionadoId) {
    await cargas.cargarTodo(dispositivos.seleccionadoId)
  }
  void jerarquia.cargarJerarquia()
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

/** Reintento manual del error de jerarquía que la tarjeta de selección muestra inline (H-3). */
function recargarJerarquia(): void {
  void jerarquia.cargarJerarquia()
}
</script>

<template>
  <div class="cargas-page flex-1 overflow-y-auto">
    <div class="mx-auto max-w-7xl px-4 pt-4 sm:px-6">
      <div class="max-w-md">
        <!-- Sin `permite-nodo-agregado`: esta vista no atiende `seleccionar-nodo`, así que el chip
             de total agregado no debe renderizarse (H-9). -->
        <SelectorJerarquicoDispositivo
          :dispositivos="dispositivos.catalogo"
          :seleccionado-id="dispositivos.seleccionadoId"
          :areas="jerarquia.areas"
          :nodos="jerarquia.nodos"
          :cargando="jerarquia.cargando"
          :error="jerarquia.error"
          :sin-plantas-configuradas="jerarquia.sinPlantasConfiguradas"
          @seleccionar="seleccionarDispositivo"
          @reintentar="recargarJerarquia"
        />
        <details class="mt-3">
          <summary class="cursor-pointer text-xs text-dm-text-muted touch-manipulation">
            Ver lista completa de dispositivos
          </summary>
          <div class="mt-2">
            <DeviceSelector
              :dispositivos="dispositivos.catalogo"
              :seleccionado-id="dispositivos.seleccionadoId"
              @seleccionar="seleccionarDispositivo"
            />
          </div>
        </details>
      </div>
    </div>
    <CargasView
      :device-id="dispositivos.seleccionadoId"
      :puede-escribir="auth.puedeEscribir"
      :es-invitado="auth.esSoloLectura"
    />
  </div>
</template>
