<script setup lang="ts">
import { computed } from 'vue'
import { useDispositivosStore } from '@/features/telemetria/stores/dispositivos'

const dispositivosStore = useDispositivosStore()
const totalDispositivos = computed(() => dispositivosStore.catalogo.length)
</script>

<template>
  <div class="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8" data-test="vista-layout">
    <!-- Cabecera de Vista -->
    <header class="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
      <div>
        <h1 class="text-2xl font-bold text-dm-text-0 sm:text-3xl">Layout de Planta</h1>
        <p class="mt-1 text-sm text-dm-text-muted">
          Distribución física 2D de naves industriales, salas técnicas y ubicación de medidores.
        </p>
      </div>

      <div class="flex items-center gap-2">
        <span
          class="inline-flex items-center gap-1.5 rounded-full border border-dm-primary/30 bg-dm-primary/10 px-3 py-1 text-xs font-semibold text-dm-primary"
        >
          <span class="h-2 w-2 rounded-full bg-dm-primary animate-pulse" />
          <span>Vista Espacial 2D</span>
        </span>
      </div>
    </header>

    <!-- Mapa Espacial Conceptual de Planta -->
    <div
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

      <!-- Grid de Zonas de Planta -->
      <div class="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3 py-2">
        <div
          class="rounded-xl border border-dm-text-0/10 bg-dm-surface-1/40 p-4 transition hover:border-dm-primary/40 hover:bg-dm-surface-1/60"
        >
          <div class="flex items-center justify-between">
            <span class="text-xs font-bold text-dm-primary">ZONA A</span>
            <span class="rounded bg-dm-success/15 px-2 py-0.5 text-xs font-bold text-dm-success"
              >OPERATIVA</span
            >
          </div>
          <h3 class="mt-2 font-bold text-dm-text-0">Nave de Inyección y Moldeo</h3>
          <p class="mt-1 text-xs text-dm-text-muted">Área: 1,200 m² · 4 Máquinas activas</p>
          <div
            class="mt-3 flex items-center justify-between text-xs text-dm-text-muted border-t border-dm-text-0/5 pt-2"
          >
            <span>Carga promedio:</span>
            <strong class="text-dm-text-0">280 kW</strong>
          </div>
        </div>

        <div
          class="rounded-xl border border-dm-text-0/10 bg-dm-surface-1/40 p-4 transition hover:border-dm-primary/40 hover:bg-dm-surface-1/60"
        >
          <div class="flex items-center justify-between">
            <span class="text-xs font-bold text-dm-primary">ZONA B</span>
            <span class="rounded bg-dm-success/15 px-2 py-0.5 text-xs font-bold text-dm-success"
              >OPERATIVA</span
            >
          </div>
          <h3 class="mt-2 font-bold text-dm-text-0">Sala de Compresores y Neumática</h3>
          <p class="mt-1 text-xs text-dm-text-muted">Área: 350 m² · 2 Compresores tornillo</p>
          <div
            class="mt-3 flex items-center justify-between text-xs text-dm-text-muted border-t border-dm-text-0/5 pt-2"
          >
            <span>Carga promedio:</span>
            <strong class="text-dm-text-0">190 kW</strong>
          </div>
        </div>

        <div
          class="rounded-xl border border-dm-text-0/10 bg-dm-surface-1/40 p-4 transition hover:border-dm-primary/40 hover:bg-dm-surface-1/60"
        >
          <div class="flex items-center justify-between">
            <span class="text-xs font-bold text-dm-primary">ZONA C</span>
            <span class="rounded bg-dm-success/15 px-2 py-0.5 text-xs font-bold text-dm-success"
              >OPERATIVA</span
            >
          </div>
          <h3 class="mt-2 font-bold text-dm-text-0">Subestación Transformadora y TGBT</h3>
          <p class="mt-1 text-xs text-dm-text-muted">Área: 180 m² · Celda MT + Trafo 1000 kVA</p>
          <div
            class="mt-3 flex items-center justify-between text-xs text-dm-text-muted border-t border-dm-text-0/5 pt-2"
          >
            <span>Potencia Total:</span>
            <strong class="text-dm-text-0">620 kW</strong>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
