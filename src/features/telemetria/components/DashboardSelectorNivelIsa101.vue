<script setup lang="ts">
import {
  NIVELES_HMI_INFO,
  type NivelHmiIsa101,
} from '@/features/telemetria/dominio/dashboardNiveles'

defineProps<{
  nivelJerarquico: NivelHmiIsa101
}>()

const emit = defineEmits<{
  seleccionar: [nivel: NivelHmiIsa101]
}>()

const TABS: ReadonlyArray<{ nivel: NivelHmiIsa101; dataTest: string; etiqueta: string }> = [
  { nivel: 'todos', dataTest: 'tab-nivel-todos', etiqueta: 'Vista Integrada' },
  { nivel: 1, dataTest: 'tab-nivel-1', etiqueta: 'Nivel 1: Panorama' },
  { nivel: 2, dataTest: 'tab-nivel-2', etiqueta: 'Nivel 2: Supervisión' },
  { nivel: 3, dataTest: 'tab-nivel-3', etiqueta: 'Nivel 3: Detalle' },
  { nivel: 4, dataTest: 'tab-nivel-4', etiqueta: 'Nivel 4: Diagnóstico' },
]
</script>

<template>
  <!-- Navegación Jerárquica de 4 Niveles Operativos (ANSI/ISA-101.01 §1) -->
  <div class="mb-3 sm:mb-4">
    <div
      data-test="selector-nivel-isa-101"
      role="tablist"
      aria-label="Nivel de visualización operativa ISA-101"
      class="flex flex-wrap items-center gap-1.5 sm:gap-2 p-1 rounded-xl bg-dm-surface-0/60 border border-dm-text-0/10 text-xs sm:text-sm"
    >
      <span
        class="px-2 text-dm-text-muted font-mono font-medium hidden sm:inline"
        aria-hidden="true"
      >
        ISA-101:
      </span>
      <button
        v-for="tab in TABS"
        :key="String(tab.nivel)"
        type="button"
        :data-test="tab.dataTest"
        role="tab"
        :aria-selected="nivelJerarquico === tab.nivel"
        class="px-2.5 py-1.5 rounded-lg font-medium transition cursor-pointer min-h-[48px] flex items-center"
        :class="
          nivelJerarquico === tab.nivel
            ? 'bg-dm-primary text-dm-on-primary shadow-sm font-semibold'
            : 'text-dm-text-muted hover:text-dm-text-0 hover:bg-dm-surface-1'
        "
        @click="emit('seleccionar', tab.nivel)"
      >
        {{ tab.etiqueta }}
      </button>
    </div>
    <!-- Indicador de Nivel Activo y Propósito Operativo -->
    <div
      data-test="indicador-nivel-activo"
      class="mt-1.5 px-2 text-[11px] sm:text-xs text-dm-text-muted flex items-center gap-1.5"
    >
      <span class="font-semibold text-dm-text-0">
        {{ NIVELES_HMI_INFO[nivelJerarquico].titulo }}:
      </span>
      <span>{{ NIVELES_HMI_INFO[nivelJerarquico].descripcion }}</span>
    </div>
  </div>
</template>
