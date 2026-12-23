<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'

import { vistaDeRol } from '@/app/vistasPorRol'
import { useAuthStore } from '@/features/auth/stores/authStore'
import CostoEstimadoFacturaCard from '@/features/facturas/components/CostoEstimadoFacturaCard.vue'
import { useDispositivosStore } from '@/features/telemetria/stores/dispositivos'
import DashboardView from '@/features/telemetria/views/DashboardView.vue'
import SeccionPlegable from '@/shared/ui/SeccionPlegable.vue'

/**
 * Dashboard según el rol (specs/ui-por-rol.md): los mismos componentes con otro orden y otras
 * secciones abiertas. Vive en `app` porque el resumen del gerente suma el costo, que es de facturas.
 */
const route = useRoute()
const auth = useAuthStore()
const dispositivos = useDispositivosStore()

const vista = computed(() => vistaDeRol(auth.rol))
const esResumen = computed(() => vista.value?.inicio === 'resumen')
const plantaRuta = computed(() => String(route.params.plantaId ?? ''))
const plantaId = computed(
  () => dispositivos.plantaPorSlugOId(plantaRuta.value)?.id ?? plantaRuta.value,
)
const CLASE_ENLACE =
  'inline-flex min-h-[48px] items-center font-semibold text-dm-text-0 underline underline-offset-4'
</script>

<template>
  <DashboardView
    :titulo="esResumen ? 'Resumen' : 'Dashboard'"
    :detalle-abierto="vista?.detalleAbierto ?? null"
    :inicio-en-equipo="vista?.inicio === 'equipo'"
    :resumen="esResumen"
    :puede-escribir="auth.puedeEscribir"
  >
    <template v-if="esResumen && plantaId" #destacado>
      <section data-test="resumen-costo" class="mb-4">
        <h2 class="mb-1 text-sm text-dm-text-muted">Costo estimado del período</h2>
        <CostoEstimadoFacturaCard :planta-id="plantaId" />
      </section>
    </template>
    <template v-if="esResumen" #pie>
      <SeccionPlegable
        titulo="Ver detalle técnico"
        clave="detalle-tecnico"
        :abierto-por-defecto="false"
      >
        <nav aria-label="Detalle técnico" class="flex flex-wrap gap-x-8">
          <RouterLink
            :class="CLASE_ENLACE"
            :to="{ name: 'unifilar', params: { plantaId: plantaRuta } }"
            >Unifilar</RouterLink
          >
          <RouterLink :class="CLASE_ENLACE" :to="{ name: 'dispositivos' }">Dispositivos</RouterLink>
        </nav>
      </SeccionPlegable>
    </template>
  </DashboardView>
</template>
