<script setup lang="ts">
import { onMounted, watch } from 'vue'

import { useAuthStore } from '@/features/auth/stores/authStore'
import { useCargasStore } from '@/features/cargas/stores/cargas'
import CargasView from '@/features/cargas/views/CargasView.vue'
import SelectorJerarquicoDispositivo from '@/features/telemetria/components/SelectorJerarquicoDispositivo.vue'
import { useSeleccionTelemetria } from '@/features/telemetria/composables/useSeleccionTelemetria'
import { useDispositivosStore } from '@/features/telemetria/stores/dispositivos'
import { useJerarquiaDispositivosStore } from '@/features/telemetria/stores/jerarquiaDispositivos'

const auth = useAuthStore()
const dispositivos = useDispositivosStore()
const cargas = useCargasStore()
const jerarquia = useJerarquiaDispositivosStore()
const { dispositivoSeleccionadoId, seleccionarDispositivo: seleccionarDispositivoEnUrl } =
  useSeleccionTelemetria()

onMounted(async () => {
  if (dispositivos.catalogo.length === 0) {
    await dispositivos.cargarCatalogo()
  }
  const idUrlValido =
    dispositivoSeleccionadoId.value &&
    dispositivos.catalogo.some((d) => d.id === dispositivoSeleccionadoId.value)
      ? dispositivoSeleccionadoId.value
      : null
  const idInicial = idUrlValido ?? dispositivos.seleccionadoId

  if (idInicial) {
    dispositivos.seleccionar(idInicial)
    if (dispositivoSeleccionadoId.value !== idInicial) {
      seleccionarDispositivoEnUrl(idInicial)
    }
    await cargas.cargarTodo(idInicial)
  }
  void jerarquia.cargarJerarquia()
})

watch(
  [() => dispositivos.catalogo, dispositivoSeleccionadoId],
  ([catalogo, idUrl]) => {
    if (!catalogo || catalogo.length === 0) return
    const urlValida = !!idUrl && catalogo.some((d) => d.id === idUrl)
    if (urlValida && idUrl !== dispositivos.seleccionadoId) {
      dispositivos.seleccionar(idUrl)
      return
    }
    if (!urlValida && dispositivos.seleccionadoId && dispositivos.seleccionadoId !== idUrl) {
      seleccionarDispositivoEnUrl(dispositivos.seleccionadoId)
    }
  },
  { immediate: true },
)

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
  seleccionarDispositivoEnUrl(id)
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
          :nodos="jerarquia.nodos"
          :cargando="jerarquia.cargando"
          :error="jerarquia.error"
          :sin-plantas-configuradas="jerarquia.sinPlantasConfiguradas"
          @seleccionar="seleccionarDispositivo"
          @reintentar="recargarJerarquia"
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
