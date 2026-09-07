<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { MetricasOeePanel } from '@/features/disponibilidad'
import DeviceSelector from '@/features/telemetria/components/DeviceSelector.vue'
import { useDispositivosStore } from '@/features/telemetria/stores/dispositivos'

const dispositivos = useDispositivosStore()

onMounted(async () => {
  if (dispositivos.catalogo.length === 0) {
    await dispositivos.cargarCatalogo()
  }
})

const maquinaIdActual = computed(() => {
  return dispositivos.seleccionadoId || 'maq-prensa-01'
})

function seleccionarDispositivo(id: string): void {
  dispositivos.seleccionar(id)
}
</script>

<template>
  <div class="disponibilidad-page flex-1 overflow-y-auto">
    <div class="mx-auto max-w-7xl px-4 pt-4 sm:px-6">
      <div class="mb-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div class="max-w-xs">
          <DeviceSelector
            :dispositivos="dispositivos.catalogo"
            :seleccionado-id="dispositivos.seleccionadoId"
            @seleccionar="seleccionarDispositivo"
          />
        </div>
        <div class="text-xs text-dm-text-muted">Módulo de Mantenimiento Productivo Total (TPM)</div>
      </div>

      <MetricasOeePanel :maquina-id="maquinaIdActual" />
    </div>
  </div>
</template>
