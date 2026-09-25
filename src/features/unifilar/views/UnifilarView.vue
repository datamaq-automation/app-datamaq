<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import LayoutEspacialPanel from '@/features/unifilar/components/LayoutEspacialPanel.vue'
import SvgUnifilarCanvas from '@/features/unifilar/components/SvgUnifilarCanvas.vue'
import UnifilarDetalleDrawer from '@/features/unifilar/components/UnifilarDetalleDrawer.vue'
import UnifilarToolbar from '@/features/unifilar/components/UnifilarToolbar.vue'
import { useUnifilarStore } from '@/features/unifilar/stores/unifilar'
import {
  DELAY_AVISO_REDIRECCION_MS,
  useAvisoRedireccion,
} from '@/shared/composables/useAvisoRedireccion'

const props = withDefaults(
  defineProps<{
    totalDispositivos?: number
    /**
     * UUID real de la planta, ya resuelto desde el slug o UUID de la ruta
     * (`app/views/UnifilarPage.vue`, `specs/slugs-legibles-en-url.md`) — esta feature no puede
     * importar el store de `telemetria` para resolverlo acá (regla FSD).
     */
    plantaId?: string | null
  }>(),
  { totalDispositivos: 0, plantaId: null },
)

const unifilarStore = useUnifilarStore()
const route = useRoute()
const router = useRouter()
const { mostrar: mostrarAviso, limpiar: limpiarAviso } = useAvisoRedireccion()

const canvasRef = ref<InstanceType<typeof SvgUnifilarCanvas> | null>(null)

const dispositivoActual = computed(() => unifilarStore.dispositivoActivo)
const topologiaConfigurada = computed(() => unifilarStore.topologiaConfigurada)
const modoVisualizacion = computed(() => unifilarStore.modoVisualizacion)
const nodoSeleccionadoId = computed(() => unifilarStore.nodoSeleccionadoId)

const plantaId = computed(() => props.plantaId ?? undefined)

watch(plantaId, (nueva, anterior) => {
  if (nueva !== anterior) void unifilarStore.cargarTopologiaReal(nueva)
})

// Planta ajena o inexistente (404 `planta_no_encontrada`): se avisa y, tras un instante, se va a
// la entrada, que resuelve la planta activa, sin mostrar un diagrama vacío.
watch(
  () => unifilarStore.plantaNoPermitida,
  (noPermitida) => {
    if (noPermitida && router && route) {
      const destino = { name: 'unifilar-entrada', query: { ...route.query } }
      mostrarAviso('Esta planta no está disponible, te llevamos a tu planta activa')
      setTimeout(() => {
        limpiarAviso()
        void router.replace(destino)
      }, DELAY_AVISO_REDIRECCION_MS)
    }
  },
)

onMounted(async () => {
  await unifilarStore.cargarTopologiaReal(plantaId.value)
  if (route?.query?.nodo && typeof route.query.nodo === 'string') {
    unifilarStore.seleccionarNodo(route.query.nodo)
  }
})

function onSelectNode(id: string) {
  unifilarStore.seleccionarNodo(id)
  if (router && route) {
    router.replace({ query: { ...route.query, nodo: id } })
  }
}

function onCloseDrawer() {
  unifilarStore.seleccionarNodo(null)
  if (router && route) {
    const resto = { ...route.query }
    delete resto.nodo
    router.replace({ query: resto })
  }
}

function onZoomIn() {
  canvasRef.value?.zoomIn()
}

function onZoomOut() {
  canvasRef.value?.zoomOut()
}

function onResetView() {
  canvasRef.value?.resetView()
}
</script>

<template>
  <div class="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8" data-test="vista-unifilar">
    <!-- Cabecera de Vista -->
    <header class="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
      <div>
        <div class="flex items-center gap-3">
          <h1 class="text-2xl font-bold text-dm-text-0 sm:text-3xl">Diagrama Unifilar Eléctrico</h1>
          <span
            class="hidden rounded-md border border-dm-primary/30 bg-dm-primary/10 px-2.5 py-0.5 text-xs font-bold uppercase tracking-wider text-dm-primary sm:inline-block"
          >
            IEC 60617 / 61439
          </span>
        </div>
        <p class="mt-1 text-sm text-dm-text-muted">
          Topología esquemática vectorial de distribución de potencia, jerarquía de barras y
          aparamenta de corte en tiempo real.
        </p>
      </div>

      <div class="flex items-center gap-3">
        <div v-if="dispositivoActual" class="text-right">
          <span class="text-xs text-dm-text-muted">Medidor activo:</span>
          <p class="text-sm font-bold text-dm-text-0">
            {{ dispositivoActual.nombre || dispositivoActual.device_uid }}
          </p>
        </div>
        <span
          class="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-400"
        >
          <span class="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
          <span>Topología en Vivo</span>
        </span>
      </div>
    </header>

    <!-- Barra de Herramientas (Modos, Zoom y Leyenda) -->
    <div class="mb-4">
      <UnifilarToolbar
        :modo="modoVisualizacion"
        @update:modo="unifilarStore.setModoVisualizacion($event)"
        @zoom-in="onZoomIn"
        @zoom-out="onZoomOut"
        @reset-view="onResetView"
      />
    </div>

    <!-- Modo Layout Espacial: reemplaza el diagrama SVG por el plano de áreas de planta -->
    <LayoutEspacialPanel
      v-if="modoVisualizacion === 'layout'"
      :total-dispositivos="totalDispositivos"
    />

    <!-- Sin topología real configurada: no se muestra un diagrama de ejemplo como si fuera real -->
    <div
      v-else-if="!topologiaConfigurada"
      data-test="unifilar-sin-topologia"
      class="rounded-2xl border border-dashed border-dm-text-0/15 bg-dm-surface-0/60 p-8 text-center"
    >
      <p class="text-sm font-semibold text-dm-text-0">Topología no configurada para esta planta</p>
      <p class="mt-1 text-xs text-dm-text-muted">
        Todavía no hay un diagrama unifilar real cargado para esta instalación.
      </p>
    </div>

    <!-- Contenedor Principal de Diagrama y Panel Lateral -->
    <div v-else class="grid grid-cols-1 gap-6 lg:grid-cols-12">
      <!-- Lienzo SVG del Diagrama Unifilar -->
      <div
        :class="nodoSeleccionadoId ? 'lg:col-span-8' : 'lg:col-span-12'"
        class="transition-all duration-300"
      >
        <SvgUnifilarCanvas
          ref="canvasRef"
          :nodo-seleccionado-id="nodoSeleccionadoId"
          @select-node="onSelectNode"
        />
      </div>

      <!-- Drawer Lateral de Detalle Técnico / Telemetría -->
      <div v-if="nodoSeleccionadoId" class="lg:col-span-4">
        <UnifilarDetalleDrawer @close="onCloseDrawer" />
      </div>
    </div>
  </div>
</template>
