<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'

import { logDebug } from '@/shared/utils/logger'
import { obtenerVersion } from '@/shared/utils/version'

export interface EstadoDevBadge {
  rama: string
  commit: string
  sucio?: boolean
}

const props = defineProps<{
  version?: string
  rama?: string
  fechaBuild?: string
}>()

const versionBuild = obtenerVersion()
const ramaDinamica = ref<string | null>(null)
const commitDinamico = ref<string | null>(null)

const ramaVisible = computed(() => {
  if (props.rama !== undefined) return props.rama
  if (ramaDinamica.value !== null) return ramaDinamica.value
  return versionBuild.rama
})

const commitVisible = computed(() => {
  if (props.version !== undefined) return props.version
  if (commitDinamico.value !== null) return commitDinamico.value
  return versionBuild.version
})

const fechaVisible = computed(() => props.fechaBuild ?? versionBuild.fechaBuild)

const textoVisible = computed(() => {
  const r = ramaVisible.value?.trim()
  const c = commitVisible.value?.trim() || 'dev'
  if (r && r !== '(sin rama)') {
    return `build ${r} ${c}`
  }
  return `build ${c}`
})

// Oculto por debajo de `lg`: fijo en la esquina tapa el pie y el campo del asistente.
onMounted(async () => {
  if (!import.meta.env.DEV) return

  try {
    const respuesta = await fetch('/__estado-dev')
    if (!respuesta.ok) return
    const datos = (await respuesta.json()) as Partial<EstadoDevBadge>
    if (datos && typeof datos.commit === 'string') {
      commitDinamico.value = datos.commit
      if (typeof datos.rama === 'string') {
        ramaDinamica.value = datos.rama
      }
    }
  } catch (err) {
    // Si la consulta a /__estado-dev falla, cae al valor de build sin romper la página
    logDebug('version_badge:estado_dev_no_disponible', {
      error: err instanceof Error ? err.message : String(err),
    })
  }
})
</script>

<template>
  <aside
    aria-label="Versión de la aplicación"
    class="version-badge hidden lg:block fixed bottom-2 right-2 z-50 rounded-full bg-dm-bg-0/80 px-2.5 py-1 text-[10px] font-medium text-dm-text-muted shadow-sm"
    :title="fechaVisible"
  >
    {{ textoVisible }}
  </aside>
</template>
