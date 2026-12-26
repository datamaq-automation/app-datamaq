<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'

import type { Dispositivo } from '@/core/types/dispositivo'
import type { NodoUnifilar } from '@/core/types/plantaUnifilar'
import { construirArbolUnifilar } from '@/features/telemetria/dominio/arbolUnifilar'

const svgRef = ref<SVGElement>()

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

onMounted(() => {
  // Medidas verificadas en montaje; solo si hay problemas de layout, agregar logDebug
})

interface NodoVisual {
  id: string
  nombre: string
  tipo: string
  nivel: number
  posicionEnNivel: number
  x: number
  y: number
  dispositivos: Dispositivo[]
  esNodoAgregado: boolean
  nivelTension?: string | null
}

interface Conexion {
  x1: number
  y1: number
  x2: number
  y2: number
}

const CANVAS_WIDTH = 280
const NODE_RADIUS = 14
const LEVEL_SPACING_Y = 56
const PADDING_Y = 24
/** Tramo que baja de un nodo a sus medidores. */
const BAJADA_MEDIDORES = 20
const PADDING_X = 30

// Mapeo de tipos a colores sutiles
const colorPorTipo: Record<string, { fill: string; stroke: string }> = {
  acometida: { fill: 'fill-dm-warning/15', stroke: 'stroke-dm-warning/50' },
  transformador: { fill: 'fill-cyan-500/15', stroke: 'stroke-cyan-500/50' },
  tgbt: { fill: 'fill-blue-500/15', stroke: 'stroke-blue-500/50' },
  seccional: { fill: 'fill-slate-500/15', stroke: 'stroke-slate-500/50' },
  carga: { fill: 'fill-slate-400/15', stroke: 'stroke-slate-400/50' },
}

function obtenerColorNodo(tipo: string) {
  return colorPorTipo[tipo.toLowerCase()] ?? colorPorTipo['carga']!
}

function generarLabel(nombre: string, nivelTension?: string | null): string {
  // Prioridad de opciones para mostrar (en orden de preferencia)

  // 1. Palabras completas cortas (< 6 caracteres)
  const palabras = nombre.split(' ')
  const palabraCorta = palabras.find((p) => p.length <= 6)
  if (palabraCorta) {
    return palabraCorta.substring(0, 6).toUpperCase()
  }

  // 2. Si tiene nivel de tensión (MT/BT), usar eso
  if (nivelTension) {
    return nivelTension.toUpperCase()
  }

  // 3. Primeras 2-3 palabras si el total es corto
  if (nombre.length <= 10) {
    return nombre.substring(0, 6).toUpperCase()
  }

  // 4. Acrónimo (última opción)
  return nombre
    .split(' ')
    .map((p) => p[0])
    .join('')
    .toUpperCase()
    .slice(0, 3)
}

function construirArbolConPosiciones(
  raices: ReturnType<typeof construirArbolUnifilar>['raices'],
): NodoVisual[] {
  const nodosVisuales: NodoVisual[] = []
  const nodosEnNivel: Map<number, NodoVisual[]> = new Map()

  function recorrer(rama: (typeof raices)[0], nivel: number) {
    if (!nodosEnNivel.has(nivel)) {
      nodosEnNivel.set(nivel, [])
    }

    const nodoVisual: NodoVisual = {
      id: rama.nodo.id,
      nombre: rama.nodo.nombre,
      tipo: rama.nodo.tipo || 'nodo',
      nivel,
      posicionEnNivel: nodosEnNivel.get(nivel)!.length,
      x: 0,
      y: 0,
      dispositivos: rama.dispositivos,
      esNodoAgregado: props.nodoSeleccionadoId === rama.nodo.id,
      nivelTension: rama.nodo.nivel_tension,
    }

    nodosEnNivel.get(nivel)!.push(nodoVisual)
    nodosVisuales.push(nodoVisual)

    for (const hijo of rama.hijos) {
      recorrer(hijo, nivel + 1)
    }
  }

  for (const raiz of raices) {
    recorrer(raiz, 0)
  }

  // Calcular posiciones X centradas por nivel
  nodosEnNivel.forEach((nodos, nivel) => {
    const totalNodos = nodos.length
    const espacioDisponible = CANVAS_WIDTH - 2 * PADDING_X
    const espacioEntre = totalNodos > 1 ? espacioDisponible / (totalNodos - 1) : 0

    nodos.forEach((nodo, index) => {
      if (totalNodos === 1) {
        nodo.x = CANVAS_WIDTH / 2
      } else {
        nodo.x = PADDING_X + index * espacioEntre
      }
      nodo.y = PADDING_Y + nivel * LEVEL_SPACING_Y
    })
  })

  return nodosVisuales
}

const nodosVisuales = computed(() => construirArbolConPosiciones(arbol.value.raices))

/** El alto sale de los niveles que hay: con uno fijo, la mitad del recuadro quedaba vacía. */
const alto = computed(() => {
  const ultimoNodo = Math.max(PADDING_Y, ...nodosVisuales.value.map((n) => n.y))
  return ultimoNodo + NODE_RADIUS + BAJADA_MEDIDORES + 6
})

// Calcular conexiones entre nodos (líneas rectas tipo esquema unifilar)
const conexiones = computed(() => {
  const conex: Conexion[] = []
  const nodosMap = new Map(nodosVisuales.value.map((n) => [n.id, n]))

  const raices = arbol.value.raices
  function agregarConexiones(rama: (typeof raices)[0]) {
    const nodoPadre = nodosMap.get(rama.nodo.id)
    if (!nodoPadre) return

    // Conexiones a hijos (nodos)
    if (rama.hijos.length > 0) {
      const hijosConMapa = rama.hijos
        .map((h) => ({ hijo: h, nodo: nodosMap.get(h.nodo.id) }))
        .filter((h) => h.nodo !== undefined) as Array<{
        hijo: (typeof rama.hijos)[0]
        nodo: NonNullable<typeof nodosMap extends Map<string, infer V> ? V : never>
      }>

      if (hijosConMapa.length > 0) {
        const yIntermedio = nodoPadre.y + 25
        const xMin = Math.min(...hijosConMapa.map((h) => h.nodo.x))
        const xMax = Math.max(...hijosConMapa.map((h) => h.nodo.x))

        // 1. Línea vertical desde padre hacia abajo
        conex.push({
          x1: nodoPadre.x,
          y1: nodoPadre.y + NODE_RADIUS,
          x2: nodoPadre.x,
          y2: yIntermedio,
        })

        // 2. Línea horizontal entre el mínimo y máximo de hijos
        if (hijosConMapa.length > 1) {
          conex.push({
            x1: xMin,
            y1: yIntermedio,
            x2: xMax,
            y2: yIntermedio,
          })
        }

        // 3. Líneas verticales desde la línea horizontal a cada hijo
        for (const { nodo } of hijosConMapa) {
          conex.push({
            x1: nodo.x,
            y1: yIntermedio,
            x2: nodo.x,
            y2: nodo.y - NODE_RADIUS,
          })
        }
      }

      // Recursión a hijos
      for (const hijo of rama.hijos) {
        agregarConexiones(hijo)
      }
    }

    // Conexiones a dispositivos dentro del nodo (solo línea vertical)
    if (rama.dispositivos.length > 0) {
      const y1 = nodoPadre.y + NODE_RADIUS
      const y2 = nodoPadre.y + NODE_RADIUS + BAJADA_MEDIDORES
      conex.push({
        x1: nodoPadre.x,
        y1: y1,
        x2: nodoPadre.x,
        y2: y2,
      })
    }
  }

  for (const raiz of raices) {
    agregarConexiones(raiz)
  }

  return conex
})
</script>

<template>
  <div class="flex flex-col gap-2">
    <h2 class="text-sm font-semibold text-dm-text-muted">Topología</h2>

    <svg
      ref="svgRef"
      :width="CANVAS_WIDTH"
      :height="alto"
      :viewBox="`0 0 ${CANVAS_WIDTH} ${alto}`"
      data-test="diagrama-topologia"
      class="rounded-lg border border-dm-border/50 bg-dm-surface-1/30"
    >
      <!-- Grid de fondo sutil -->
      <defs>
        <pattern id="mini-grid" width="20" height="20" patternUnits="userSpaceOnUse">
          <circle cx="10" cy="10" r="0.5" class="fill-dm-text-0/5" />
        </pattern>
      </defs>
      <rect :width="CANVAS_WIDTH" :height="alto" fill="url(#mini-grid)" />

      <!-- Aristas (líneas rectas) -->
      <g stroke="currentColor" stroke-width="1.5" fill="none" class="text-dm-text-0/30">
        <line
          v-for="(conn, idx) in conexiones"
          :key="`conn-${idx}`"
          :x1="conn.x1"
          :y1="conn.y1"
          :x2="conn.x2"
          :y2="conn.y2"
        />
      </g>

      <!-- Nodos como círculos con acrónimos -->
      <g v-for="nodo in nodosVisuales" :key="nodo.id">
        <circle
          :cx="nodo.x"
          :cy="nodo.y"
          :r="NODE_RADIUS"
          :class="
            nodo.esNodoAgregado || nodo.dispositivos.some((d) => d.id === seleccionadoId)
              ? 'fill-dm-primary/25 stroke-dm-primary stroke-2'
              : obtenerColorNodo(nodo.tipo).fill +
                ' ' +
                obtenerColorNodo(nodo.tipo).stroke +
                ' stroke-1.5'
          "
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
        >
          <title>{{ nodo.nombre }}</title>
        </circle>
        <!-- Label dentro del círculo (texto o acrónimo según espacio) -->
        <text
          :x="nodo.x"
          :y="nodo.y + 4"
          text-anchor="middle"
          dominant-baseline="middle"
          class="font-bold pointer-events-none select-none"
          :class="[
            nodo.esNodoAgregado || nodo.dispositivos.some((d) => d.id === seleccionadoId)
              ? 'fill-dm-primary'
              : 'fill-dm-text-0/60',
            generarLabel(nodo.nombre, nodo.nivelTension).length <= 3 ? 'text-[8px]' : 'text-[7px]',
          ]"
        >
          {{ generarLabel(nodo.nombre, nodo.nivelTension) }}
        </text>
      </g>
    </svg>

    <!-- Leyenda -->
    <div class="flex flex-wrap gap-2 text-[10px] text-dm-text-muted">
      <span v-if="seleccionadoId || nodoSeleccionadoId" class="flex items-center gap-1.5">
        <span class="inline-block h-2.5 w-2.5 rounded-full bg-dm-primary" />
        <span>Seleccionado</span>
      </span>
      <span class="flex items-center gap-1.5">
        <span
          class="inline-block h-2.5 w-2.5 rounded-full border border-dm-text-0/30 bg-dm-surface-0"
        />
        <span>Disponible</span>
      </span>
    </div>
  </div>
</template>
