<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import { resolverRutaLegada, type DestinoLegado } from '@/app/router/rutasLegadas'
import { vistaDeRol } from '@/app/vistasPorRol'
import { useAuthStore } from '@/features/auth/stores/authStore'
import { useDispositivosStore } from '@/features/telemetria/stores/dispositivos'
import BaseButton from '@/shared/ui/BaseButton.vue'
import { logInfo } from '@/shared/utils/logger'

/**
 * Entrada sin planta en el path (`/`, `/cargas`, `/unifilar` y los enlaces viejos con
 * `?dispositivo=`/`?nodo=`): averigua la planta y redirige con `replace` a la ruta
 * `/plantas/:plantaId/…` (ver `app/router/rutasLegadas.ts`).
 *
 * Solo necesita el id de la planta activa (la primera de `dispositivos.plantas`, igual que
 * `App.vue`) — no la jerarquía completa. Pedirla acá con `jerarquia.cargarJerarquia()` duplicaba
 * el fetch de áreas+unifilar que `DashboardView` vuelve a hacer con el id real tras la redirección.
 */
const props = defineProps<{ destino: DestinoLegado }>()

const auth = useAuthStore()
const route = useRoute()
const router = useRouter()
const dispositivos = useDispositivosStore()

const estado = ref<'resolviendo' | 'sin-planta' | 'error'>('resolviendo')

async function resolver(): Promise<void> {
  const entraSinSeleccion = props.destino === 'dashboard' && Object.keys(route.query).length === 0
  if (entraSinSeleccion && vistaDeRol(auth.rol)?.inicio === 'plantas') {
    await router.replace({ name: 'plantas' })
    return
  }
  estado.value = 'resolviendo'
  const traeDispositivo =
    typeof route.query.dispositivo === 'string' || typeof route.query.dispositivos === 'string'
  // Solo un `?dispositivo=` necesita el catálogo de toda la organización (para hallar su planta).
  await Promise.all([
    dispositivos.plantas.length === 0 ? dispositivos.cargarPlantas() : Promise.resolve(),
    traeDispositivo ? dispositivos.cargarCatalogo() : Promise.resolve(),
  ])
  const destino = resolverRutaLegada(props.destino, route.query, {
    catalogo: dispositivos.catalogo,
    plantaActivaId: dispositivos.plantas[0]?.id ?? null,
    slugDePlanta: (plantaId) => dispositivos.plantaPorSlugOId(plantaId)?.slug ?? null,
  })
  if (destino) {
    logInfo('router:ruta_legada_resuelta', { desde: route.name ?? null, hacia: destino.name })
    await router.replace(destino)
    return
  }
  estado.value = dispositivos.error ? 'error' : 'sin-planta'
}

onMounted(() => void resolver())
</script>

<template>
  <div class="p-3 sm:p-4">
    <p v-if="estado === 'resolviendo'" data-test="resolviendo-ruta" class="text-sm text-dm-text-1">
      Cargando planta…
    </p>
    <div
      v-else-if="estado === 'error'"
      role="alert"
      data-test="error-ruta"
      class="flex flex-wrap items-center gap-3 rounded-xl border border-dm-danger/30 bg-dm-danger/10 px-4 py-3 text-sm text-dm-danger"
    >
      <span>{{ dispositivos.error }}</span>
      <BaseButton data-test="reintentar-ruta" @click="resolver">Reintentar</BaseButton>
    </div>
    <p
      v-else
      data-test="sin-planta"
      class="rounded-xl border border-dm-text-0/10 bg-dm-surface-1 px-4 py-3 text-sm text-dm-text-0"
    >
      Tu organización todavía no tiene plantas configuradas.
    </p>
  </div>
</template>
