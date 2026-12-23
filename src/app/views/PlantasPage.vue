<script setup lang="ts">
import { computed, onMounted } from 'vue'

import { resumirPlantas } from '@/app/resumenPlantas'
import { useAlertasStore } from '@/features/telemetria/stores/alertas'
import { useDispositivosStore } from '@/features/telemetria/stores/dispositivos'

/** Inicio de DataMaq (specs/ui-por-rol.md): todas las plantas, primero las que piden atención. */
const dispositivos = useDispositivosStore()
const alertas = useAlertasStore()

onMounted(() => {
  if (dispositivos.plantas.length === 0) void dispositivos.cargarPlantas()
  void dispositivos.cargarCatalogo()
  if (!alertas.cargando) void alertas.cargar(undefined, true)
})

const filas = computed(() =>
  resumirPlantas(dispositivos.plantas, dispositivos.catalogo, alertas.abiertas),
)
const cargando = computed(() => dispositivos.cargando || alertas.cargando)
</script>

<template>
  <div class="p-3 sm:p-4">
    <h1 class="mb-3 text-lg font-semibold text-dm-text-0 sm:text-xl">Plantas</h1>

    <p v-if="dispositivos.error" role="alert" class="mb-3 text-sm text-dm-danger">
      {{ dispositivos.error }}
    </p>
    <p v-if="alertas.error" role="alert" class="mb-3 text-sm text-dm-danger">
      No se pudieron cargar las alarmas.
    </p>

    <p v-if="cargando" class="text-sm text-dm-text-muted">Cargando plantas…</p>
    <p v-else-if="filas.length === 0" class="text-sm text-dm-text-muted">
      No hay plantas para mostrar.
    </p>
    <ul v-else class="divide-y divide-dm-text-0/10">
      <li v-for="fila in filas" :key="fila.id">
        <RouterLink
          data-test="fila-planta"
          :to="{ name: 'planta', params: { plantaId: fila.ruta } }"
          class="flex min-h-[56px] flex-wrap items-center gap-x-6 gap-y-1 py-3 text-sm text-dm-text-0 no-underline hover:bg-dm-surface-1"
        >
          <strong class="mr-auto text-base">{{ fila.nombre }}</strong>
          <span :class="fila.enLinea < fila.medidores ? 'text-dm-danger' : 'text-dm-text-muted'">
            {{
              fila.medidores === 0
                ? 'Sin datos de medidores'
                : `${fila.enLinea} de ${fila.medidores} medidores en línea`
            }}
          </span>
          <span
            v-if="!alertas.error"
            :class="fila.criticas > 0 ? 'text-dm-danger' : 'text-dm-text-muted'"
          >
            {{
              fila.alarmas === 0
                ? 'Sin alarmas'
                : `${fila.alarmas} ${fila.alarmas === 1 ? 'alarma' : 'alarmas'}`
            }}<template v-if="fila.alarmasInactivos > 0">
              · {{ fila.alarmasInactivos }} de equipo inactivo</template
            >
          </span>
        </RouterLink>
      </li>
    </ul>
  </div>
</template>
