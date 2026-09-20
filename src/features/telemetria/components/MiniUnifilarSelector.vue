<script setup lang="ts">
import { computed } from 'vue'

import type { Dispositivo } from '@/core/types/dispositivo'
import type { NodoUnifilar } from '@/core/types/plantaUnifilar'
import { construirArbolUnifilar } from '@/features/telemetria/dominio/arbolUnifilar'

const props = withDefaults(
  defineProps<{
    dispositivos: Dispositivo[]
    nodos: NodoUnifilar[]
    seleccionadoId: string | null
    nodoSeleccionadoId?: string | null
    permiteNodoAgregado?: boolean
  }>(),
  {
    nodoSeleccionadoId: null,
    permiteNodoAgregado: false,
  },
)

const emit = defineEmits<{
  (e: 'seleccionar', id: string): void
  (e: 'seleccionar-nodo', nodoId: string): void
}>()

const arbol = computed(() => construirArbolUnifilar(props.nodos, props.dispositivos))

// Mapeo simple de tipo a icono SVG
const iconosPorTipo: Record<string, string> = {
  acometida: '⚡',
  transformador: '🔄',
  tgbt: '📦',
  seccional: '→',
  carga: '💾',
}

interface NodoVisual {
  id: string
  nombre: string
  tipo: string
  nivel: number
  dispositivos: Dispositivo[]
  esNodoAagregado: boolean
}

function construirNodosVisuales(raices: ReturnType<typeof construirArbolUnifilar>['raices']): NodoVisual[] {
  const nodosVisuales: NodoVisual[] = []

  function recorrer(rama: typeof raices[0], nivel: number) {
    nodosVisuales.push({
      id: rama.nodo.id,
      nombre: rama.nodo.nombre,
      tipo: rama.nodo.tipo || 'nodo',
      nivel,
      dispositivos: rama.dispositivos,
      esNodoAagregado: props.nodoSeleccionadoId === rama.nodo.id,
    })
    for (const hijo of rama.hijos) {
      recorrer(hijo, nivel + 1)
    }
  }

  for (const raiz of raices) {
    recorrer(raiz, 0)
  }

  return nodosVisuales
}

const nodosVisuales = computed(() => construirNodosVisuales(arbol.value.raices))

// Dimensiones del canvas
const CANVAS_WIDTH = 280
const CANVAS_HEIGHT = 300
const NODE_RADIUS = 12
const LEVEL_SPACING_Y = 70
const NODE_SPACING_X = 40

function calcularPosicionNodo(index: number, nivel: number) {
  const totalNiveles = Math.max(...nodosVisuales.value.map((n) => n.nivel)) + 1
  const x = 40 + (index % 3) * NODE_SPACING_X
  const y = 30 + nivel * LEVEL_SPACING_Y
  return { x, y }
}
</script>

<template>
  <div class="flex flex-col gap-2">
    <h2 class="text-sm font-semibold text-dm-text-muted">Topología</h2>

    <svg
      :width="CANVAS_WIDTH"
      :height="CANVAS_HEIGHT"
      viewBox="0 0 280 300"
      class="rounded-lg border border-dm-border/50 bg-dm-surface-1/30"
    >
      <!-- Grid de fondo sutil -->
      <defs>
        <pattern id="mini-grid" width="20" height="20" patternUnits="userSpaceOnUse">
          <circle cx="10" cy="10" r="0.5" class="fill-dm-text-0/5" />
        </pattern>
      </defs>
      <rect width="280" height="300" fill="url(#mini-grid)" />

      <!-- Nodos como círculos -->
      <g v-for="(nodo, idx) in nodosVisuales" :key="nodo.id">
        <circle
          :cx="calcularPosicionNodo(idx, nodo.nivel).x"
          :cy="calcularPosicionNodo(idx, nodo.nivel).y"
          :r="NODE_RADIUS"
          :class="
            nodo.esNodoAagregado || nodo.dispositivos.some((d) => d.id === seleccionadoId)
              ? 'fill-dm-primary/20 stroke-dm-primary'
              : 'fill-dm-surface-0 stroke-dm-text-0/20'
          "
          stroke-width="1.5"
          style="cursor: pointer"
          @click="
            nodo.dispositivos.length === 1
              ? emit('seleccionar', nodo.dispositivos[0]!.id)
              : permiteNodoAgregado
                ? emit('seleccionar-nodo', nodo.id)
                : nodo.dispositivos[0]
                  ? emit('seleccionar', nodo.dispositivos[0].id)
                  : null
          "
        />
        <text
          :x="calcularPosicionNodo(idx, nodo.nivel).x"
          :y="calcularPosicionNodo(idx, nodo.nivel).y + 4"
          text-anchor="middle"
          class="text-[9px] font-medium pointer-events-none select-none"
          :class="
            nodo.esNodoAagregado || nodo.dispositivos.some((d) => d.id === seleccionadoId)
              ? 'fill-dm-primary'
              : 'fill-dm-text-0/60'
          "
        >
          {{ nodo.nombre.slice(0, 3) }}
        </text>
      </g>
    </svg>

    <!-- Leyenda -->
    <div class="flex flex-wrap gap-1 text-[10px] text-dm-text-muted">
      <span v-if="seleccionadoId || nodoSeleccionadoId" class="flex items-center gap-1">
        <span class="inline-block h-2 w-2 rounded-full bg-dm-primary" />
        <span>Seleccionado</span>
      </span>
      <span class="flex items-center gap-1">
        <span class="inline-block h-2 w-2 rounded-full border border-dm-text-0/20" />
        <span>Disponible</span>
      </span>
    </div>
  </div>
</template>
