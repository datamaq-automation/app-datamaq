<script setup lang="ts">
import { onMounted, watch } from 'vue'

import { useAuthStore } from '@/features/auth/stores/authStore'
import { useCargasStore } from '@/features/analisis-cargas/stores/cargas'
import CargasView from '@/features/analisis-cargas/views/CargasView.vue'
import SelectorJerarquicoDispositivo from '@/features/telemetria/components/SelectorJerarquicoDispositivo.vue'
import { useSeleccionTelemetria } from '@/features/telemetria/composables/useSeleccionTelemetria'
import { useDispositivosStore } from '@/features/telemetria/stores/dispositivos'
import { useJerarquiaDispositivosStore } from '@/features/telemetria/stores/jerarquiaDispositivos'

const auth = useAuthStore()
const dispositivos = useDispositivosStore()
const cargas = useCargasStore()
const jerarquia = useJerarquiaDispositivosStore()
// Planta y medidor vienen de la ruta (`/plantas/:plantaId/dispositivos/:dispositivoId/cargas`);
// `/plantas/:plantaId/cargas` sin medidor se completa con el default de la planta.
const {
  plantaIdReal,
  dispositivoSeleccionadoId,
  seleccionarDispositivo: seleccionarDispositivoEnUrl,
  irAPlantaActiva,
} = useSeleccionTelemetria()

async function cargarPlanta(): Promise<void> {
  if (!plantaIdReal.value) return
  void jerarquia.cargarJerarquia(plantaIdReal.value)
  if (dispositivos.plantaCatalogo !== plantaIdReal.value || dispositivos.catalogo.length === 0) {
    await dispositivos.cargarCatalogo(plantaIdReal.value)
  }
  if (dispositivos.seleccionadoId && dispositivos.seleccionadoId !== cargas.deviceId) {
    await cargas.cargarTodo(dispositivos.seleccionadoId)
  }
}

onMounted(() => void cargarPlanta())
// Planta ajena o inexistente (404 `planta_no_encontrada`): a la planta activa, sin mostrar datos.
watch(
  () => jerarquia.plantaNoPermitida,
  (noPermitida) => {
    if (noPermitida) irAPlantaActiva()
  },
)
watch(plantaIdReal, (nueva, anterior) => {
  if (nueva !== anterior) void cargarPlanta()
})

// Reconciliación ruta ↔ store, contra el catálogo de esta planta (ver DashboardView): un medidor
// válido en la ruta manda; si falta o no es de la planta, se reemplaza la URL por el default.
watch(
  [
    () => dispositivos.catalogo,
    () => dispositivos.plantaCatalogo,
    plantaIdReal,
    dispositivoSeleccionadoId,
  ],
  ([catalogo, plantaCatalogo, planta, idUrl]) => {
    if (!planta || plantaCatalogo !== planta || catalogo.length === 0) return
    const urlValida = !!idUrl && catalogo.some((d) => d.id === idUrl)
    if (urlValida && idUrl !== dispositivos.seleccionadoId) {
      dispositivos.seleccionar(idUrl)
      return
    }
    if (!urlValida && dispositivos.seleccionadoId && dispositivos.seleccionadoId !== idUrl) {
      seleccionarDispositivoEnUrl(dispositivos.seleccionadoId, { reemplazar: true })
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
  void jerarquia.cargarJerarquia(plantaIdReal.value ?? undefined)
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
