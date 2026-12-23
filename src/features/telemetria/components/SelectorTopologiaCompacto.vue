<script setup lang="ts">
import { computed } from 'vue'

import type { Dispositivo } from '@/core/types/dispositivo'
import type { NodoUnifilar } from '@/core/types/plantaUnifilar'
import SelectorJerarquicoDispositivo from '@/features/telemetria/components/SelectorJerarquicoDispositivo.vue'
import { useMenuDesplegable } from '@/shared/composables/useMenuDesplegable'

/**
 * Qué se está viendo, en una línea; la topología se abre para cambiarlo (specs/ui-por-rol.md).
 * Un error o la falta de plantas se muestra siempre, sin abrir nada.
 */
const props = withDefaults(
  defineProps<{
    dispositivos: Dispositivo[]
    seleccionadoId: string | null
    nodos: NodoUnifilar[]
    nodoSeleccionadoId?: string | null
    cargando?: boolean
    error?: string | null
    sinPlantasConfiguradas?: boolean
    /** El host atiende `seleccionar-nodo` (ver SelectorJerarquicoDispositivo). */
    permiteNodoAgregado?: boolean
  }>(),
  {
    nodoSeleccionadoId: null,
    cargando: false,
    error: null,
    sinPlantasConfiguradas: false,
    permiteNodoAgregado: false,
  },
)

const emit = defineEmits<{
  (e: 'seleccionar', id: string): void
  (e: 'seleccionar-nodo', nodoId: string): void
  (e: 'reintentar'): void
}>()

const { abierto, contenedorRef, alternar, cerrar } = useMenuDesplegable()

const hayProblema = computed(() => props.sinPlantasConfiguradas || Boolean(props.error))

const contexto = computed(() => {
  if (props.nodoSeleccionadoId) {
    const nodo = props.nodos.find((n) => n.id === props.nodoSeleccionadoId)
    return `${nodo?.nombre ?? props.nodoSeleccionadoId} (total)`
  }
  const equipo = props.dispositivos.find((d) => d.id === props.seleccionadoId)
  if (!equipo) return props.cargando ? 'Cargando equipos…' : 'Elegir equipo'
  const nodo = props.nodos.find((n) => n.id === equipo.nodo_unifilar_id)
  return nodo ? `${nodo.nombre} › ${equipo.nombre}` : equipo.nombre
})

function elegir(id: string): void {
  emit('seleccionar', id)
  cerrar()
}

function elegirNodo(id: string): void {
  emit('seleccionar-nodo', id)
  cerrar()
}
</script>

<template>
  <SelectorJerarquicoDispositivo
    v-if="hayProblema"
    v-bind="props"
    @reintentar="emit('reintentar')"
  />
  <div v-else ref="contenedorRef" class="relative max-w-md" @keydown.escape="cerrar">
    <button
      type="button"
      data-test="btn-abrir-topologia"
      class="flex min-h-[48px] w-full cursor-pointer touch-manipulation items-center justify-between gap-2 rounded-xl border border-dm-border bg-dm-surface-0 px-3 py-2 text-left text-sm font-semibold text-dm-text-0 transition-colors hover:bg-dm-surface-1"
      :aria-expanded="abierto"
      :title="contexto"
      @click="alternar"
    >
      <span class="min-w-0 truncate"
        ><span class="sr-only">Estás viendo: </span>{{ contexto }}</span
      >
      <svg
        class="h-4 w-4 shrink-0 text-dm-text-muted transition-transform"
        :class="abierto ? 'rotate-180' : ''"
        fill="none"
        viewBox="0 0 24 24"
        stroke="currentColor"
        stroke-width="2"
        aria-hidden="true"
      >
        <path stroke-linecap="round" stroke-linejoin="round" d="M19 9l-7 7-7-7" />
      </svg>
    </button>
    <div
      v-if="abierto"
      data-test="panel-topologia"
      class="absolute inset-x-0 top-full z-30 mt-1 max-h-[60vh] overflow-y-auto rounded-xl border border-dm-border bg-dm-surface-0 p-3 shadow-xl"
    >
      <SelectorJerarquicoDispositivo
        v-bind="props"
        @seleccionar="elegir"
        @seleccionar-nodo="elegirNodo"
      />
    </div>
  </div>
</template>
