<script setup lang="ts">
import { MARCA } from '@/shared/config/marca'
import { computed } from 'vue'

import type { NodoUnifilar } from '@/core/types/plantaUnifilar'
import { construirArbolUnifilar } from '@/features/telemetria/dominio/arbolUnifilar'
import SimboloAcometidaMT from '@/shared/ui/electrotecnia/SimboloAcometidaMT.vue'
import SimboloTrafo from '@/shared/ui/electrotecnia/SimboloTrafo.vue'

/**
 * Diagrama unifilar resumido para "/": acometida + transformador(es), dinámico desde
 * `NodoUnifilar` real (no el mock de `features/unifilar`). Reutiliza por composición los mismos
 * símbolos IEC 60617 del diagrama completo de `/unifilar` (ver `SimboloAcometidaMT`/`SimboloTrafo`,
 * refactorizados para aceptar solo `nombre` cuando no hay datos ricos del mock). El color de cada
 * símbolo (ámbar MT / azul BT) ya distingue el nivel de tensión sin necesidad de badge adicional.
 *
 * Cardinalidad: backend confirmó (2026-09-19) que no hay tope duro; recomendaron diseñar hasta
 * ~10-15 nodos como caso holgado. Este componente solo grafica acometida + transformadores
 * directos de esa acometida — no todo el árbol (alimentadores/dispositivos quedan fuera del
 * resumen a propósito, es la duda pendiente de "mecanismo de selección de dispositivo puntual").
 */
const props = defineProps<{
  nodos: NodoUnifilar[]
  nodoSeleccionadoId?: string | null
  cargando?: boolean
  error?: string | null
  sinPlantasConfiguradas?: boolean
}>()

const emit = defineEmits<{
  (e: 'seleccionar-nodo', nodoId: string): void
  (e: 'reintentar'): void
}>()

// El árbol viene del mismo derivador de dominio que usa el selector — un solo lugar donde vive
// "cómo se arma la jerarquía". La raíz es la primera del árbol (una planta tiene una acometida;
// si hubiera varias raíces, backend confirmó que no lo valida, se toma la primera por `orden`).
const arbol = computed(() => construirArbolUnifilar(props.nodos, []))

const acometida = computed<NodoUnifilar | null>(() => arbol.value.raices[0]?.nodo ?? null)

const transformadores = computed<NodoUnifilar[]>(
  () =>
    arbol.value.raices[0]?.hijos
      .filter((h) => h.nodo.tipo === 'transformador')
      .map((h) => h.nodo) ?? [],
)

const ESPACIADO_X = 220
const MARGEN_X = 40
const ALTO = 220

const anchoTotal = computed(
  () => Math.max(transformadores.value.length, 1) * ESPACIADO_X + MARGEN_X * 2,
)

function xTrafo(indice: number): number {
  const n = transformadores.value.length
  const centro = anchoTotal.value / 2
  const inicio = centro - ((n - 1) * ESPACIADO_X) / 2
  return inicio + indice * ESPACIADO_X
}
</script>

<template>
  <div class="flex flex-col gap-3">
    <h2 class="text-sm font-semibold text-dm-text-muted">Qué estás viendo</h2>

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
        administrador de {{ MARCA.nombreCorto }} para vincular tus medidores y comenzar el
        monitoreo.
      </p>
    </div>

    <div
      v-else-if="error"
      data-test="error-unifilar-resumen"
      role="alert"
      class="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-dm-danger/30 bg-dm-danger/10 px-3 py-2 text-xs text-dm-danger"
    >
      <span class="flex items-center gap-1.5">
        <span aria-hidden="true">⚠️</span>
        <span>{{ error }}</span>
      </span>
      <button
        type="button"
        data-test="btn-reintentar-unifilar-resumen"
        class="touch-manipulation cursor-pointer rounded-lg border border-dm-danger/40 bg-dm-danger/20 px-2.5 py-1 text-xs font-semibold text-dm-danger transition hover:bg-dm-danger/30 active:scale-95"
        @click="emit('reintentar')"
      >
        Reintentar
      </button>
    </div>

    <div
      v-else-if="cargando"
      data-test="cargando-unifilar-resumen"
      role="status"
      class="h-[180px] animate-pulse rounded-xl bg-dm-surface-1/60"
    >
      <span class="sr-only">Cargando topología…</span>
    </div>

    <p
      v-else-if="!acometida"
      data-test="sin-topologia-unifilar-resumen"
      class="text-sm text-dm-text-muted"
    >
      No hay datos de topología para esta planta.
    </p>

    <svg
      v-else
      data-test="svg-unifilar-resumen"
      :viewBox="`0 0 ${anchoTotal} ${ALTO}`"
      class="w-full"
      style="max-height: 220px"
      role="img"
      :aria-label="`Diagrama unifilar resumido: ${acometida.nombre} y ${transformadores.length} transformador(es)`"
    >
      <line
        v-for="(t, i) in transformadores"
        :key="`arista-${t.id}`"
        :x1="anchoTotal / 2"
        y1="60"
        :x2="xTrafo(i)"
        y2="150"
        stroke="var(--color-dm-warning)"
        stroke-width="2"
      />

      <SimboloAcometidaMT
        :x="anchoTotal / 2"
        :y="50"
        :nombre="acometida.nombre"
        :activo="nodoSeleccionadoId === acometida.id"
        @click="emit('seleccionar-nodo', acometida.id)"
      />

      <SimboloTrafo
        v-for="(t, i) in transformadores"
        :key="t.id"
        :x="xTrafo(i)"
        :y="160"
        :nombre="t.nombre"
        :activo="nodoSeleccionadoId === t.id"
        @click="emit('seleccionar-nodo', t.id)"
      />
    </svg>
  </div>
</template>
