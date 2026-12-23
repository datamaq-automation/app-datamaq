<script setup lang="ts">
defineProps<{
  hayTramoVivo: boolean
  hayUmbrales: boolean
  esMonofasico: boolean
  tieneFaseR: boolean
  tieneFaseS: boolean
  tieneFaseT: boolean
}>()

const verTotal = defineModel<boolean>('verTotal', { required: true })
const verFaseR = defineModel<boolean>('verFaseR', { required: true })
const verFaseS = defineModel<boolean>('verFaseS', { required: true })
const verFaseT = defineModel<boolean>('verFaseT', { required: true })
</script>

<template>
  <div class="flex flex-wrap items-center justify-end gap-2 px-1 text-xs">
    <!-- Badge "EN VIVO": visible mientras el tramo final del gráfico venga del WebSocket -->
    <span
      v-if="hayTramoVivo"
      data-test="badge-en-vivo"
      class="mr-auto inline-flex items-center gap-1.5 rounded-lg border border-dm-success/40 bg-dm-success/15 px-2 py-1 text-[10px] font-bold uppercase tracking-wide text-dm-success"
    >
      <span class="relative flex h-2 w-2">
        <span
          class="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-500 opacity-75"
        ></span>
        <span class="relative inline-flex h-2 w-2 rounded-full bg-emerald-500"></span>
      </span>
      En vivo
    </span>

    <!-- Badge / Tooltip pedagógico de Potencia Contratada y Demanda Cuarto-Horaria -->
    <div
      v-if="hayUmbrales"
      data-test="tooltip-demanda-pedagogica"
      class="group relative inline-flex items-center gap-1.5 rounded-lg border border-dm-warning/40 bg-dm-warning/10 px-2 py-1 text-[11px] text-dm-warning cursor-help"
      :class="{ 'mr-auto': !hayTramoVivo }"
      tabindex="0"
      role="note"
      aria-label="Información sobre penalización por potencia contratada"
    >
      <span>⚡ Límite contratado</span>
      <span class="text-xs font-semibold text-dm-warning" aria-hidden="true">ⓘ</span>
      <div
        class="absolute left-0 sm:left-1/2 bottom-full mb-1.5 hidden sm:-translate-x-1/2 w-64 rounded-lg border border-dm-surface-2 bg-dm-surface-0 p-2.5 text-[11px] leading-relaxed text-dm-text-0 shadow-xl group-hover:block group-focus:block z-30 pointer-events-none"
      >
        <p class="font-semibold text-dm-warning mb-1">Control de Demanda Cuarto-Horaria</p>
        <p class="text-dm-text-muted">
          La penalización comercial por exceso aplica sobre la potencia media integrada en bloques
          de 15 minutos (cuarto de hora), no sobre picos instantáneos breves de muestreo.
        </p>
      </div>
    </div>

    <button
      type="button"
      class="inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 min-h-[48px] min-w-[48px] font-medium transition-all duration-150 ease-out active:scale-95 cursor-pointer touch-manipulation"
      :class="
        verTotal
          ? 'border-dm-primary/40 bg-dm-primary/15 text-dm-primary shadow-sm font-semibold'
          : 'border-dm-text-0/10 border-dashed text-dm-text-muted line-through hover:text-dm-text-0'
      "
      :aria-pressed="verTotal"
      @click="verTotal = !verTotal"
    >
      <span class="h-2.5 w-2.5 rounded-full bg-dm-primary"></span>
      <span class="sm:hidden font-mono font-bold">[3Φ]</span>
      <span class="hidden sm:inline">{{
        esMonofasico ? 'Potencia Total' : 'Total Trifásico [3Φ]'
      }}</span>
    </button>

    <!-- Fase R: Marrón [R / L1] (oculta en monofásico: coincide con "Potencia Total") -->
    <button
      v-if="tieneFaseR && !esMonofasico"
      type="button"
      class="inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 min-h-[48px] min-w-[48px] font-medium transition-all duration-150 ease-out active:scale-95 cursor-pointer touch-manipulation"
      :class="
        verFaseR
          ? 'border-dm-fase-r/50 bg-dm-fase-r/25 text-[#d97706] shadow-sm font-semibold'
          : 'border-dm-text-0/10 border-dashed text-dm-text-muted line-through hover:text-dm-text-0'
      "
      :aria-pressed="verFaseR"
      @click="verFaseR = !verFaseR"
    >
      <span
        class="h-2.5 w-2.5 rounded-full"
        :class="verFaseR ? 'bg-dm-fase-r' : 'bg-dm-text-muted/40'"
      ></span>
      <span class="sm:hidden font-mono font-bold">[R / L1]</span>
      <span class="hidden sm:inline">Fase R (Marrón) [R / L1]</span>
    </button>

    <!-- Fase S: Negro [S / L2] -->
    <button
      v-if="tieneFaseS"
      type="button"
      class="inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 min-h-[48px] min-w-[48px] font-medium transition-all duration-150 ease-out active:scale-95 cursor-pointer touch-manipulation"
      :class="
        verFaseS
          ? 'border-neutral-500 bg-neutral-800 text-neutral-100 shadow-sm font-semibold'
          : 'border-dm-text-0/10 border-dashed text-dm-text-muted line-through hover:text-dm-text-0'
      "
      :aria-pressed="verFaseS"
      @click="verFaseS = !verFaseS"
    >
      <span
        class="h-2.5 w-2.5 rounded-full border border-neutral-400"
        :class="verFaseS ? 'bg-neutral-900' : 'bg-dm-text-muted/40'"
      ></span>
      <span class="sm:hidden font-mono font-bold">[S / L2]</span>
      <span class="hidden sm:inline">Fase S (Negro) [S / L2]</span>
    </button>

    <!-- Fase T: Rojo [T / L3] -->
    <button
      v-if="tieneFaseT"
      type="button"
      class="inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 min-h-[48px] min-w-[48px] font-medium transition-all duration-150 ease-out active:scale-95 cursor-pointer touch-manipulation"
      :class="
        verFaseT
          ? 'border-red-500/50 bg-red-500/20 text-red-400 shadow-sm font-semibold'
          : 'border-dm-text-0/10 border-dashed text-dm-text-muted line-through hover:text-dm-text-0'
      "
      :aria-pressed="verFaseT"
      @click="verFaseT = !verFaseT"
    >
      <span
        class="h-2.5 w-2.5 rounded-full"
        :class="verFaseT ? 'bg-red-500' : 'bg-dm-text-muted/40'"
      ></span>
      <span class="sm:hidden font-mono font-bold">[T / L3]</span>
      <span class="hidden sm:inline">Fase T (Rojo) [T / L3]</span>
    </button>
  </div>
</template>
