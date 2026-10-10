<script setup lang="ts">
import { computed } from 'vue'
import { useUnifilarStore } from '@/features/unifilar/stores/unifilar'
import PanelCriteriosNomenclatura from '@/shared/ui/nodo/PanelCriteriosNomenclatura.vue'

const unifilarStore = useUnifilarStore()

const emit = defineEmits<{
  (e: 'close'): void
}>()

const nodo = computed(() => unifilarStore.nodoSeleccionado)
const nodoId = computed(() => unifilarStore.nodoSeleccionadoId)
// El panel de criterios necesita el DTO crudo del catálogo, no el de presentación del diagrama.
const nodoUnifilar = computed(
  () => unifilarStore.nodosReales.find((n) => n.id === nodoId.value) ?? null,
)
</script>

<template>
  <div
    v-if="nodo"
    class="flex flex-col rounded-2xl border border-dm-text-0/10 bg-dm-surface-0 p-5 shadow-xl transition-all"
    data-test="unifilar-detalle-drawer"
  >
    <!-- Encabezado del Panel -->
    <div class="flex items-start justify-between border-b border-dm-text-0/10 pb-4">
      <div>
        <span
          class="inline-block rounded bg-dm-primary/10 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-dm-primary"
        >
          {{ nodo.tipo }}
        </span>
        <h3 class="mt-1 text-base font-bold text-dm-text-0">
          {{ nodo.titulo }}
        </h3>
        <p class="text-xs text-dm-text-muted">
          {{ nodo.subtitulo }}
        </p>
      </div>

      <button
        type="button"
        class="rounded-lg p-1 text-dm-text-muted hover:bg-dm-surface-1/60 hover:text-dm-text-0"
        title="Cerrar detalle"
        data-test="btn-cerrar-drawer"
        @click="emit('close')"
      >
        <svg class="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
          <path
            fill-rule="evenodd"
            d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z"
            clip-rule="evenodd"
          />
        </svg>
      </button>
    </div>

    <!-- Parámetros Electrotécnicos Nominales -->
    <div class="mt-4">
      <h4 class="text-xs font-bold uppercase tracking-wider text-dm-text-muted">
        Especificaciones de Ingeniería
      </h4>
      <div class="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
        <div v-for="d in nodo.datos" :key="d.etiqueta" class="rounded-lg bg-dm-surface-1/40 p-2.5">
          <span class="block text-[11px] text-dm-text-muted">{{ d.etiqueta }}</span>
          <span class="mt-0.5 block font-mono text-xs font-semibold text-dm-text-0">{{
            d.valor
          }}</span>
        </div>
      </div>
    </div>

    <!-- Panel de Criterios Técnicos -->
    <div v-if="nodoUnifilar" class="mt-6 border-t border-dm-text-0/10 pt-4">
      <PanelCriteriosNomenclatura :nodo="nodoUnifilar" />
    </div>
  </div>
</template>
