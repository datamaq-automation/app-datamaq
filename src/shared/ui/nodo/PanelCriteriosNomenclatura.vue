<script setup lang="ts">
import { computed } from 'vue'
import type { NodoUnifilar } from '@/core/types/plantaUnifilar'
import { construirCriterios, NO_ESPECIFICADO } from '@/shared/ui/nodo/criteriosNomenclatura'

// No hace fetch: el nodo llega por prop desde el catálogo unifilar que ya tiene cargado el store.
const props = defineProps<{
  nodo: NodoUnifilar
}>()

const criterios = computed(() => construirCriterios(props.nodo))
</script>

<template>
  <div class="panel-criterios bg-dm-surface-0 rounded-lg p-6 shadow-sm">
    <h3 class="text-lg font-bold text-dm-text-0 mb-4">Criterios Técnicos</h3>

    <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
      <section
        v-for="criterio in criterios"
        :key="criterio.id"
        class="rounded-lg border border-dm-text-0/10 p-3"
        :data-test="`criterio-${criterio.id}`"
      >
        <h4 class="mb-2 text-sm font-semibold text-dm-text-0">
          <span aria-hidden="true">{{ criterio.icono }}</span> {{ criterio.titulo }}
        </h4>
        <dl class="space-y-1">
          <div v-for="fila in criterio.filas" :key="fila.etiqueta" class="text-sm">
            <dt class="inline font-medium text-dm-text-1">{{ fila.etiqueta }}:</dt>
            <dd
              class="ml-1 inline"
              :class="fila.valor === NO_ESPECIFICADO ? 'text-dm-text-muted' : 'text-dm-text-0'"
            >
              {{ fila.valor }}
            </dd>
          </div>
        </dl>
      </section>
    </div>
  </div>
</template>
