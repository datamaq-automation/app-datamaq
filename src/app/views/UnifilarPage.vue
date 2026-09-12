<script setup lang="ts">
import { watchEffect } from 'vue'

import { useDispositivosStore } from '@/features/telemetria/stores/dispositivos'
import { useTelemetriaStore } from '@/features/telemetria/stores/telemetria'
import { useUnifilarStore } from '@/features/unifilar/stores/unifilar'
import UnifilarView from '@/features/unifilar/views/UnifilarView.vue'

const dispositivos = useDispositivosStore()
const telemetria = useTelemetriaStore()
const unifilar = useUnifilarStore()

watchEffect(() => {
  unifilar.vincularTelemetria(dispositivos.seleccionado, telemetria.ultima)
})
</script>

<template>
  <UnifilarView :total-dispositivos="dispositivos.catalogo.length" />
</template>
