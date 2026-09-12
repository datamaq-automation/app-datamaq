<script setup lang="ts">
import { onMounted, ref } from 'vue'

import { obtenerAreasPlanta } from '@/core/services/telemetry'
import type { AreaPlanta } from '@/core/types/plantaAreas'
import { logError } from '@/shared/utils/logger'

withDefaults(
  defineProps<{
    totalDispositivos?: number
  }>(),
  { totalDispositivos: 0 },
)

const areas = ref<AreaPlanta[]>([])
const cargandoAreas = ref(false)
const errorAreas = ref<string | null>(null)

async function cargarAreas(): Promise<void> {
  cargandoAreas.value = true
  errorAreas.value = null
  try {
    const respuesta = await obtenerAreasPlanta()
    areas.value = respuesta.areas
  } catch (e) {
    errorAreas.value = e instanceof Error ? e.message : 'Error al cargar áreas de planta'
    logError('layout:error_cargar_areas', { error: errorAreas.value })
  } finally {
    cargandoAreas.value = false
  }
}

onMounted(() => {
  void cargarAreas()
})
</script>

<template>
  <div
    data-test="panel-layout-espacial"
    class="rounded-2xl border border-dm-text-0/10 bg-dm-surface-0/80 p-5 shadow-lg backdrop-blur sm:p-6"
  >
    <div class="mb-4 flex items-center justify-between border-b border-dm-text-0/10 pb-4">
      <div>
        <h2 class="text-lg font-semibold text-dm-text-0">Plano General de Instalaciones</h2>
        <p class="text-xs text-dm-text-muted">
          Monitoreo distribuido por zonas operativas y centros de consumo
        </p>
      </div>
      <div class="text-right">
        <span class="text-xs text-dm-text-muted">Medidores monitoreados:</span>
        <p class="text-sm font-bold text-dm-text-0">{{ totalDispositivos }} activos</p>
      </div>
    </div>

    <p v-if="cargandoAreas" class="py-4 text-sm text-dm-text-muted">Cargando áreas de planta…</p>

    <p
      v-else-if="errorAreas"
      role="alert"
      class="rounded-xl border border-dm-danger/30 bg-dm-danger/10 px-4 py-3 text-sm text-dm-danger"
    >
      {{ errorAreas }}
    </p>

    <p v-else-if="areas.length === 0" class="py-4 text-sm text-dm-text-muted">
      Sin áreas configuradas para esta planta.
    </p>

    <div
      v-else
      data-test="grid-areas-planta"
      class="grid grid-cols-1 gap-4 py-2 md:grid-cols-2 lg:grid-cols-3"
    >
      <div
        v-for="area in areas"
        :key="area.area_id"
        data-test="tarjeta-area-planta"
        class="rounded-xl border border-dm-text-0/10 bg-dm-surface-1/40 p-4 transition hover:border-dm-primary/40 hover:bg-dm-surface-1/60"
      >
        <div class="flex items-center justify-between">
          <h3 class="font-bold text-dm-text-0">{{ area.nombre }}</h3>
          <span class="rounded bg-dm-success/15 px-2 py-0.5 text-xs font-bold text-dm-success">
            {{ area.dispositivos_activos_count }}/{{ area.dispositivos_total_count }} activos
          </span>
        </div>
        <p class="mt-1 text-xs text-dm-text-muted">
          Área:
          {{
            area.superficie_m2 !== null
              ? `${area.superficie_m2.toLocaleString('es-AR')} m²`
              : 'superficie no cargada'
          }}
          · {{ area.lineas_count }} línea(s)
        </p>
        <div
          class="mt-3 flex items-center justify-between text-xs text-dm-text-muted border-t border-dm-text-0/5 pt-2"
        >
          <span>Carga promedio:</span>
          <strong class="text-dm-text-0">{{ area.carga_promedio_kw }} kW</strong>
        </div>
      </div>
    </div>
  </div>
</template>
