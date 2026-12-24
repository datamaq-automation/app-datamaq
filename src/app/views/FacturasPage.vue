<script setup lang="ts">
import { computed, onMounted, watch } from 'vue'
import { useRoute } from 'vue-router'

import FacturasView from '@/features/facturas/views/FacturasView.vue'
import { useFacturasStore } from '@/features/facturas/stores/facturasStore'
import { useDispositivosStore } from '@/features/telemetria/stores/dispositivos'

const route = useRoute()
const facturas = useFacturasStore()
const dispositivos = useDispositivosStore()

const plantaIdRuta = computed(() => {
  const valor = route.params.plantaId
  return typeof valor === 'string' ? valor : null
})
// Slug o UUID de la ruta resuelto al UUID real (`specs/done/slugs-legibles-en-url.md`).
const plantaId = computed(
  () => dispositivos.plantaPorSlugOId(plantaIdRuta.value ?? '')?.id ?? plantaIdRuta.value,
)

onMounted(() => {
  if (dispositivos.plantas.length === 0) void dispositivos.cargarPlantas()
  if (plantaId.value) void facturas.cargarHistorico(plantaId.value)
})

watch(plantaId, (nueva, anterior) => {
  if (nueva && nueva !== anterior) void facturas.cargarHistorico(nueva)
})
</script>

<template>
  <div class="facturas-page flex-1 overflow-y-auto">
    <FacturasView v-if="plantaId" :planta-id="plantaId" />
  </div>
</template>
