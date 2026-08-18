<script setup lang="ts">
import { computed } from 'vue'

import { obtenerVersion } from '@/shared/utils/version'

const props = defineProps<{
  version?: string
  fechaBuild?: string
}>()

const versionVisible = computed(() => props.version ?? obtenerVersion().version)
const fechaVisible = computed(() => props.fechaBuild ?? obtenerVersion().fechaBuild)
</script>

<template>
  <div
    class="version-badge fixed bottom-2 right-2 z-50 rounded-full bg-dm-bg-0/80 px-2.5 py-1 text-[10px] font-medium text-dm-text-muted shadow-sm"
    :title="fechaVisible"
  >
    build {{ versionVisible }}
  </div>
</template>
