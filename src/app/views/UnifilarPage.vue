<script setup lang="ts">
import { useDispositivosStore } from '@/features/telemetria/stores/dispositivos'
import UnifilarView from '@/features/unifilar/views/UnifilarView.vue'

const dispositivos = useDispositivosStore()
</script>

<template>
  <UnifilarView :total-dispositivos="dispositivos.catalogo.length" />
</template>
