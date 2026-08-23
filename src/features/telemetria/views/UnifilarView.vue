<script setup lang="ts">
import { computed } from 'vue'
import { useDispositivosStore } from '@/features/telemetria/stores/dispositivos'

const dispositivosStore = useDispositivosStore()

const dispositivoActual = computed(() => dispositivosStore.seleccionado)
</script>

<template>
  <div class="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8" data-test="vista-unifilar">
    <!-- Cabecera de Vista -->
    <header class="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
      <div>
        <h1 class="text-2xl font-bold text-dm-text-0 sm:text-3xl">Diagrama Unifilar Eléctrico</h1>
        <p class="mt-1 text-sm text-dm-text-muted">
          Topología de distribución de potencia, jerarquía de barras y estado de alimentadores en
          tiempo real.
        </p>
      </div>

      <div class="flex items-center gap-2">
        <span
          class="inline-flex items-center gap-1.5 rounded-full border border-dm-primary/30 bg-dm-primary/10 px-3 py-1 text-xs font-semibold text-dm-primary"
        >
          <span class="h-2 w-2 rounded-full bg-dm-primary animate-pulse" />
          <span>Topología Eléctrica</span>
        </span>
      </div>
    </header>

    <!-- Panel de Vista Previa del Árbol de Potencia -->
    <div
      class="rounded-2xl border border-dm-text-0/10 bg-dm-surface-0/80 p-5 shadow-lg backdrop-blur sm:p-6"
    >
      <div class="mb-4 flex items-center justify-between border-b border-dm-text-0/10 pb-4">
        <div>
          <h2 class="text-lg font-semibold text-dm-text-0">Jerarquía del Suministro Eléctrico</h2>
          <p class="text-xs text-dm-text-muted">
            Monitoreo aguas arriba y aguas abajo desde la acometida hasta los centros de carga
          </p>
        </div>
        <div v-if="dispositivoActual" class="text-right">
          <span class="text-xs text-dm-text-muted">Dispositivo activo:</span>
          <p class="text-sm font-bold text-dm-text-0">
            {{ dispositivoActual.nombre || dispositivoActual.device_uid }}
          </p>
        </div>
      </div>

      <!-- Diagrama Conceptual Interactivo -->
      <div class="space-y-4 py-2">
        <!-- Nivel 1: Acometida MT -->
        <div
          class="flex items-center gap-4 rounded-xl border border-dm-text-0/10 bg-dm-surface-1/40 p-4 transition hover:bg-dm-surface-1/60"
        >
          <div
            class="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-amber-500/15 text-amber-500 font-black text-sm"
          >
            MT
          </div>
          <div class="flex-1">
            <div class="flex items-center justify-between">
              <h3 class="font-bold text-dm-text-0">Acometida Media Tensión (13.2 kV)</h3>
              <span class="rounded bg-dm-success/15 px-2 py-0.5 text-xs font-bold text-dm-success"
                >NORMAL</span
              >
            </div>
            <p class="text-xs text-dm-text-muted">Red de Distribución Externa · 50 Hz</p>
          </div>
        </div>

        <!-- Conector Vertical -->
        <div class="flex justify-center -my-2">
          <div class="h-6 w-0.5 bg-dm-text-0/20" />
        </div>

        <!-- Nivel 2: Transformador MT/BT -->
        <div
          class="flex items-center gap-4 rounded-xl border border-dm-primary/20 bg-dm-surface-1/40 p-4 transition hover:bg-dm-surface-1/60"
        >
          <div
            class="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-dm-primary/15 text-dm-primary font-black text-sm"
          >
            TR
          </div>
          <div class="flex-1">
            <div class="flex items-center justify-between">
              <h3 class="font-bold text-dm-text-0">Transformador Principal (13.2 kV / 380 V)</h3>
              <span class="rounded bg-dm-success/15 px-2 py-0.5 text-xs font-bold text-dm-success"
                >CARGA: 74%</span
              >
            </div>
            <p class="text-xs text-dm-text-muted">Capacidad: 1000 kVA · Secuencia Trifásica RST</p>
          </div>
        </div>

        <!-- Conector Vertical -->
        <div class="flex justify-center -my-2">
          <div class="h-6 w-0.5 bg-dm-text-0/20" />
        </div>

        <!-- Nivel 3: TGBT Principal y Seccionales -->
        <div class="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div
            class="rounded-xl border border-dm-text-0/10 bg-dm-surface-1/30 p-3.5 transition hover:border-dm-primary/40"
          >
            <div class="flex items-center justify-between">
              <span class="text-xs font-bold text-dm-primary">TGBT-01</span>
              <span
                class="rounded bg-dm-success/15 px-1.5 py-0.2 text-[10px] font-bold text-dm-success"
                >ACTIVO</span
              >
            </div>
            <p class="mt-1 font-semibold text-dm-text-0 text-sm">Línea de Producción</p>
            <p class="mt-1 text-xs text-dm-text-muted">FP: 0.96 · 380 V</p>
          </div>

          <div
            class="rounded-xl border border-dm-text-0/10 bg-dm-surface-1/30 p-3.5 transition hover:border-dm-primary/40"
          >
            <div class="flex items-center justify-between">
              <span class="text-xs font-bold text-dm-primary">TGBT-02</span>
              <span
                class="rounded bg-dm-success/15 px-1.5 py-0.2 text-[10px] font-bold text-dm-success"
                >ACTIVO</span
              >
            </div>
            <p class="mt-1 font-semibold text-dm-text-0 text-sm">Sala de Compresores</p>
            <p class="mt-1 text-xs text-dm-text-muted">FP: 0.94 · 380 V</p>
          </div>

          <div
            class="rounded-xl border border-dm-text-0/10 bg-dm-surface-1/30 p-3.5 transition hover:border-dm-primary/40"
          >
            <div class="flex items-center justify-between">
              <span class="text-xs font-bold text-dm-primary">TGBT-03</span>
              <span
                class="rounded bg-dm-success/15 px-1.5 py-0.2 text-[10px] font-bold text-dm-success"
                >ACTIVO</span
              >
            </div>
            <p class="mt-1 font-semibold text-dm-text-0 text-sm">Servicios Auxiliares</p>
            <p class="mt-1 text-xs text-dm-text-muted">FP: 0.98 · 220 V</p>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
