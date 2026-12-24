<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { useRoute } from 'vue-router'

import { useDispositivosStore } from '@/features/telemetria/stores/dispositivos'
import UnifilarView from '@/features/unifilar/views/UnifilarView.vue'

// `UnifilarView` (feature `unifilar`) no puede importar el store de `telemetria` (regla FSD): la
// resolución de slug → UUID de planta (`specs/done/slugs-legibles-en-url.md`) se hace acá y se pasa
// como prop.
const route = useRoute()
const dispositivos = useDispositivosStore()

onMounted(() => {
  if (dispositivos.plantas.length === 0) void dispositivos.cargarPlantas()
})

const plantaIdRuta = computed(() => {
  const valor = route.params.plantaId
  return typeof valor === 'string' && valor !== '' ? valor : null
})
const plantaIdReal = computed(
  () => dispositivos.plantaPorSlugOId(plantaIdRuta.value ?? '')?.id ?? plantaIdRuta.value,
)
</script>

<template>
  <UnifilarView :total-dispositivos="dispositivos.catalogo.length" :planta-id="plantaIdReal" />
</template>
