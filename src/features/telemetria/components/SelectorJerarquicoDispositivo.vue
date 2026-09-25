<script setup lang="ts">
import { computed, watch } from 'vue'

import type { Dispositivo } from '@/core/types/dispositivo'
import type { NodoUnifilar } from '@/core/types/plantaUnifilar'
import NodoArbolItem from '@/features/telemetria/components/NodoArbolItem.vue'
import MiniUnifilarSelector from '@/features/telemetria/components/MiniUnifilarSelector.vue'
import { construirArbolUnifilar } from '@/features/telemetria/dominio/arbolUnifilar'
import { useSeleccionVisualizacion } from '@/features/telemetria/composables/useSeleccionVisualizacion'

/**
 * Árbol de la topología eléctrica real (acometida → transformador → tgbt → dispositivo), derivado
 * por `construirArbolUnifilar` (dominio, testeado en aislamiento) y pintado por `NodoArbolItem`
 * (recursivo). El componente no deriva jerarquía por su cuenta a propósito: esa lógica embebida en
 * el template fue lo que dejó a los nodos intermedios fuera del árbol sin que ningún test lo viera.
 */
const props = withDefaults(
  defineProps<{
    dispositivos: Dispositivo[]
    seleccionadoId: string | null
    nodos: NodoUnifilar[]
    /** Nodo agregado seleccionado (telemetría por nodo), si el usuario eligió uno en vez de un dispositivo. */
    nodoSeleccionadoId?: string | null
    /** La jerarquía está resolviéndose. */
    cargando?: boolean
    /** Error de carga de la jerarquía; tiene prioridad sobre `cargando`. */
    error?: string | null
    /** La organización del usuario aún no tiene ninguna planta configurada en backend. */
    sinPlantasConfiguradas?: boolean
    /**
     * El host atiende `seleccionar-nodo`. Sin esta declaración los chips de total agregado no se
     * renderizan: un control que el host no puede atender no debe existir (H-9 de la auditoría).
     */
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
  /** El usuario eligió ver la telemetría agregada de un nodo (suma de todo lo que cuelga de él), no un dispositivo puntual. */
  (e: 'seleccionar-nodo', nodoId: string): void
  /** El usuario pidió reintentar la carga de la jerarquía tras un error. */
  (e: 'reintentar'): void
}>()

const { modo, alternarModo } = useSeleccionVisualizacion()

const arbol = computed(() => construirArbolUnifilar(props.nodos, props.dispositivos))

const contextoActivo = computed(() => {
  if (props.nodoSeleccionadoId) {
    const nodo = props.nodos.find((n) => n.id === props.nodoSeleccionadoId)
    return nodo
      ? `Nodo: ${nodo.nombre} · Total agregado`
      : `Nodo: ${props.nodoSeleccionadoId} · Total agregado`
  }
  if (props.seleccionadoId) {
    const dev = props.dispositivos.find((d) => d.id === props.seleccionadoId)
    if (dev) {
      const nodo = dev.nodo_unifilar_id
        ? props.nodos.find((n) => n.id === dev.nodo_unifilar_id)
        : null
      return nodo ? `${nodo.nombre} › ${dev.nombre}` : `Equipo: ${dev.nombre}`
    }
    return `Equipo: ${props.seleccionadoId}`
  }
  return null
})

watch(
  [() => props.dispositivos, () => props.nodos],
  ([disp, nodos]) => {
    // Log solo cuando hay cambio real en cantidad (no en cada re-render)
    if (disp.length > 0 || nodos.length > 0) {
      console.log('[datamaq] selector_jerarquico:estado', {
        dispositivos: disp.length,
        nodos: nodos.length,
        seleccionado: props.seleccionadoId || props.nodoSeleccionadoId || 'ninguno',
      })
    }
  },
  { immediate: false }, // No log en mount inicial
)
</script>

<template>
  <div class="flex min-h-0 flex-col gap-3">
    <div class="flex flex-col gap-1">
      <div class="flex items-center justify-between gap-2">
        <h2 class="text-sm font-semibold text-dm-text-muted">Qué estás viendo</h2>
        <button
          type="button"
          data-test="btn-alternar-visualizacion"
          title="Alternar entre vista de árbol y topología"
          class="touch-manipulation rounded px-1.5 py-0.5 text-[10px] font-semibold transition"
          :class="
            modo === 'texto'
              ? 'bg-dm-surface-2 text-dm-text-0 hover:bg-dm-surface-1'
              : 'bg-dm-surface-1 text-dm-text-muted hover:bg-dm-surface-2'
          "
          @click="alternarModo"
        >
          {{ modo === 'texto' ? '📋 Árbol' : '🔌 Topo' }}
        </button>
      </div>
      <div
        v-if="contextoActivo"
        data-test="contexto-seleccion-activa"
        class="flex items-center gap-1.5 text-xs text-dm-text-0 rounded-lg bg-dm-surface-1/60 px-2.5 py-1.5 border border-dm-border"
      >
        <span class="text-dm-text-muted shrink-0 font-medium">Estás en:</span>
        <span class="truncate font-semibold text-dm-primary">{{ contextoActivo }}</span>
      </div>
    </div>

    <!-- Estado vacío asistido: la organización aún no tiene plantas dadas de alta -->
    <div
      v-if="sinPlantasConfiguradas"
      data-test="sin-plantas-configuradas"
      class="flex flex-col items-center justify-center gap-2 rounded-xl border border-dm-border bg-dm-surface-1/40 px-4 py-6 text-center"
    >
      <span class="text-2xl" aria-hidden="true">🏭</span>
      <p class="text-xs font-semibold text-dm-text-0">
        Tu organización aún no tiene plantas configuradas
      </p>
      <p class="max-w-xs text-xs text-dm-text-muted">
        Aún no se ha dado de alta ninguna planta de telemetría para tu cuenta. Comunicate con el
        administrador de DataMaq para vincular tus medidores y comenzar el monitoreo.
      </p>
    </div>

    <!-- Error de carga: tiene prioridad sobre el estado de carga (el error explica por qué no hay datos) -->
    <div
      v-else-if="error"
      data-test="error-jerarquia"
      role="alert"
      class="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-dm-danger/30 bg-dm-danger/10 px-3 py-2 text-xs text-dm-danger"
    >
      <span class="flex items-center gap-1.5">
        <span aria-hidden="true">⚠️</span>
        <span>{{ error }}</span>
      </span>
      <button
        type="button"
        data-test="btn-reintentar-jerarquia"
        class="touch-manipulation cursor-pointer rounded-lg border border-dm-danger/40 bg-dm-danger/20 px-2.5 py-1 text-xs font-semibold text-dm-danger transition hover:bg-dm-danger/30 active:scale-95"
        @click="emit('reintentar')"
      >
        Reintentar
      </button>
    </div>

    <!-- Carga de la jerarquía: la tarjeta ya no se ve vacía mientras se resuelve la topología -->
    <div
      v-else-if="cargando"
      data-test="cargando-jerarquia"
      role="status"
      class="flex flex-col gap-2"
    >
      <span class="sr-only">Cargando topología de la planta…</span>
      <div
        v-for="fila in 3"
        :key="fila"
        aria-hidden="true"
        class="h-9 animate-pulse rounded-xl bg-dm-surface-1/60"
      />
    </div>

    <!-- Sin equipos en el catálogo -->
    <p
      v-else-if="dispositivos.length === 0"
      data-test="sin-dispositivos"
      class="text-sm text-dm-text-muted"
    >
      No hay equipos disponibles para esta planta.
    </p>

    <!-- Modo texto: árbol jerárquico -->
    <div v-else-if="modo === 'texto'" class="flex flex-col gap-1">
      <NodoArbolItem
        v-for="raiz in arbol.raices"
        :key="raiz.nodo.id"
        :rama="raiz"
        :seleccionado-id="seleccionadoId"
        :nodo-seleccionado-id="nodoSeleccionadoId"
        :permite-nodo-agregado="permiteNodoAgregado"
        @seleccionar="emit('seleccionar', $event)"
        @seleccionar-nodo="emit('seleccionar-nodo', $event)"
      />

      <!-- Dispositivos sin nodo resoluble en esta jerarquía (sin nodo asignado, o de otra planta) -->
      <div
        v-if="arbol.huerfanos.length > 0"
        data-test="grupo-sin-asignar"
        class="flex flex-col gap-0.5"
      >
        <span class="px-2 py-1 text-xs font-medium text-dm-text-muted">Sin asignar</span>
        <button
          v-for="d in arbol.huerfanos"
          :key="d.id"
          type="button"
          data-test="btn-arbol-dispositivo"
          class="touch-manipulation ml-3 truncate rounded-lg px-2 py-1 text-left text-sm"
          :class="
            d.id === seleccionadoId
              ? 'bg-dm-primary/10 text-dm-text-0'
              : 'text-dm-text-muted hover:bg-dm-surface-2 hover:text-dm-text-0'
          "
          :aria-current="d.id === seleccionadoId ? 'true' : undefined"
          @click="emit('seleccionar', d.id)"
        >
          <span class="flex items-center gap-1">
            <span v-if="d.id === seleccionadoId" aria-hidden="true">✓</span>
            <span>{{ d.nombre }}</span>
          </span>
        </button>
      </div>
    </div>

    <!-- Modo gráfico: mini-unifilar -->
    <MiniUnifilarSelector
      v-else
      :dispositivos="dispositivos"
      :nodos="nodos"
      :seleccionado-id="seleccionadoId"
      :nodo-seleccionado-id="nodoSeleccionadoId"
      :permite-nodo-agregado="permiteNodoAgregado"
      @seleccionar="emit('seleccionar', $event)"
      @seleccionar-nodo="emit('seleccionar-nodo', $event)"
    />
  </div>
</template>
