<script setup lang="ts">
import { computed, onMounted, watch } from 'vue'
import { useRoute } from 'vue-router'

import FacturasView from '@/features/facturas/views/FacturasView.vue'
import { useFacturasStore } from '@/features/facturas/stores/facturasStore'

const route = useRoute()
const facturas = useFacturasStore()

const plantaId = computed(() => {
  const valor = route.params.plantaId
  return typeof valor === 'string' ? valor : null
})

onMounted(() => {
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
