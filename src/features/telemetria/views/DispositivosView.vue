<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'

import TablaDispositivos from '@/features/telemetria/components/TablaDispositivos.vue'
import { useDispositivosStore } from '@/features/telemetria/stores/dispositivos'

const dispositivos = useDispositivosStore()
const router = useRouter()
const plantaSeleccionadaId = ref('')

function alCambiarPlanta(evento: Event): void {
  const objetivo = evento.target as HTMLSelectElement
  plantaSeleccionadaId.value = objetivo.value
  void dispositivos.cargarCatalogo(objetivo.value || undefined)
}

function abrirDispositivo(id: string): void {
  dispositivos.seleccionar(id)
  void router.push({ name: 'dashboard' })
}

onMounted(() => {
  void dispositivos.cargarPlantas()
  void dispositivos.cargarCatalogo()
})
</script>

<template>
  <div class="p-3 sm:p-4">
    <h1 class="mb-3 text-lg font-semibold text-dm-text-0 sm:mb-4 sm:text-xl">Mis dispositivos</h1>

    <p
      v-if="dispositivos.error"
      role="alert"
      class="mb-4 rounded-xl border border-dm-danger/30 bg-dm-danger/10 px-4 py-3 text-sm text-dm-danger"
    >
      {{ dispositivos.error }}
    </p>

    <div class="mb-4 flex flex-col gap-2">
      <label for="filtro-planta" class="text-sm font-semibold text-dm-text-muted">Planta</label>
      <select
        id="filtro-planta"
        :value="plantaSeleccionadaId"
        class="w-full rounded-xl border border-dm-border-0 bg-dm-surface-1 px-3 py-2 text-sm text-dm-text-0 outline-none transition focus:border-dm-primary focus:ring-2 focus:ring-dm-primary/50 sm:w-auto"
        @change="alCambiarPlanta"
      >
        <option value="">Todas las plantas</option>
        <option v-for="planta in dispositivos.plantas" :key="planta.id" :value="planta.id">
          {{ planta.nombre }}
        </option>
      </select>
    </div>

    <TablaDispositivos
      :dispositivos="dispositivos.catalogo"
      :seleccionado-id="dispositivos.seleccionadoId"
      @seleccionar="abrirDispositivo"
    />
  </div>
</template>
