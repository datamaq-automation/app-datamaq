<script setup lang="ts">
import { computed, nextTick, ref, onMounted, watch } from 'vue'
import type { EstadoInterruptor } from '@/features/unifilar/types/unifilar'
import { recortarEtiqueta, type NodoLayout2D } from '@/features/unifilar/dominio/layoutUnifilar'
import type { TrafoInfo } from '@/shared/electrotecnia/tipos'
import SimboloAcometidaMT from '@/shared/ui/electrotecnia/SimboloAcometidaMT.vue'
import SimboloInterruptor from '@/features/unifilar/components/SimboloInterruptor.vue'
import SimboloTrafo from '@/shared/ui/electrotecnia/SimboloTrafo.vue'
import { useSvgPanZoom } from '@/features/unifilar/composables/useSvgPanZoom'
import { useUnifilarStore } from '@/features/unifilar/stores/unifilar'

defineProps<{
  nodoSeleccionadoId?: string | null
}>()

const emit = defineEmits<{
  (e: 'select-node', id: string): void
}>()

const svgRef = ref<SVGSVGElement | null>(null)
const contenidoRef = ref<SVGGElement | null>(null)
const unifilarStore = useUnifilarStore()

const nodosConBarra = computed(() => unifilarStore.layout2D.nodos.filter((n) => Boolean(n.barra)))

function trafoInfoDeNodo(nodo: NodoLayout2D): TrafoInfo | undefined {
  const p = nodo.metadatos_placa
  if (!p) return undefined

  const potencia_kVA = p['potencia_kVA']
  const tension_primaria_V = p['tension_primaria_V']
  const tension_secundaria_V = p['tension_secundaria_V']
  const ucc_porcentaje = p['ucc_porcentaje']
  const grupo_conexion = p['grupo_conexion']
  const regimen_neutro = p['regimen_neutro']

  if (
    typeof potencia_kVA !== 'number' ||
    typeof tension_primaria_V !== 'number' ||
    typeof tension_secundaria_V !== 'number' ||
    typeof ucc_porcentaje !== 'number' ||
    typeof grupo_conexion !== 'string' ||
    typeof regimen_neutro !== 'string'
  ) {
    return undefined
  }

  return {
    tag: nodo.nombre,
    potencia_kVA,
    tension_primaria_V,
    tension_secundaria_V,
    ucc_porcentaje,
    grupo_conexion,
    regimen_neutro,
  }
}

function parsearEstadoInterruptor(estado?: string): EstadoInterruptor {
  if (estado === 'abierto') return 'abierto'
  if (estado === 'trip') return 'trip'
  if (estado === 'cerrado') return 'cerrado'
  return 'cerrado'
}

const {
  viewBoxStr,
  isDragging,
  zoomIn,
  zoomOut,
  resetView,
  setSvgElement,
  onMouseDown,
  onMouseMove,
  onMouseUp,
  onTouchStart,
  onTouchMove,
  onWheel,
  zoomLevel,
  ajustarAContenido,
} = useSvgPanZoom({
  baseWidth: 1100,
  baseHeight: 680,
  minZoom: 0.5,
  maxZoom: 6,
  // En pantallas angostas el ancho real limita la escala visual a ~0.3x (viewBox panorámico
  // 1100x680 dentro de un contenedor angosto) volviendo el texto ilegible; arrancar más cerca
  // compensa eso. En pantallas anchas, zoom 1.2 centra y amplifica manteniendo todo visible.
  initialZoom: typeof window !== 'undefined' && window.innerWidth < 640 ? 2 : 1.2,
  // Contenido distribuido desde y≈50 (acometida) hasta y≈355 (TGBTs)
  // Centro vertical del contenido: (50 + 355) / 2 ≈ 202.5
  contentCenterY: 202.5,
})

/** Mide lo dibujado (símbolos y rótulos incluidos) y lo encuadra. */
function encuadrarContenido(): void {
  const grupo = contenidoRef.value
  if (typeof grupo?.getBBox !== 'function') return
  ajustarAContenido(grupo.getBBox())
}

onMounted(() => {
  setSvgElement(svgRef.value)
  encuadrarContenido()
})
watch(
  () => unifilarStore.layout2D.nodos,
  () => void nextTick(encuadrarContenido),
)

const ETIQUETA_TIPO: Record<NodoLayout2D['tipo'], string> = {
  acometida: 'Acometida',
  transformador: 'Transformador',
  tgbt: 'TGBT',
  seccional: 'Tablero seccional',
  carga: 'Carga',
}

defineExpose({
  zoomIn,
  zoomOut,
  resetView,
})
</script>

<template>
  <div
    class="relative h-[380px] w-full overflow-hidden rounded-2xl border border-dm-text-0/15 bg-dm-surface-0 shadow-inner sm:h-[500px] lg:h-[650px]"
  >
    <!-- SVG Canvas -->
    <svg
      ref="svgRef"
      class="h-full w-full select-none"
      :class="[
        isDragging ? 'cursor-grabbing' : 'cursor-grab',
        zoomLevel > 1.01 ? 'touch-none' : 'touch-pan-y',
      ]"
      :viewBox="viewBoxStr"
      preserveAspectRatio="xMidYMid meet"
      data-test="svg-unifilar-canvas"
      @mousedown="onMouseDown"
      @mousemove="onMouseMove($event, svgRef)"
      @mouseup="onMouseUp"
      @mouseleave="onMouseUp"
      @touchstart.passive="onTouchStart"
      @touchmove.passive="onTouchMove($event, svgRef)"
      @touchend="onMouseUp"
      @wheel="onWheel($event, svgRef)"
    >
      <defs>
        <!-- Patrón de Cuadrícula Milimetrada Blueprint -->
        <pattern id="grid-pattern" width="20" height="20" patternUnits="userSpaceOnUse">
          <circle cx="10" cy="10" r="0.8" class="fill-dm-text-0/10" />
        </pattern>
      </defs>

      <!-- Fondo Cuadriculado -->
      <rect x="-1000" y="-1000" width="3500" height="3000" fill="url(#grid-pattern)" />

      <!-- CONTENIDO DEL ESQUEMA UNIFILAR DINÁMICO (Layout 2D) -->
      <g v-if="unifilarStore.layout2D.nodos.length > 0" ref="contenidoRef">
        <!-- 1. Enlaces Eléctricos / Conectores -->
        <g v-for="enlace in unifilarStore.layout2D.enlaces" :key="enlace.id">
          <path
            :d="enlace.pathD"
            stroke="#0284c7"
            stroke-width="2.5"
            fill="none"
            stroke-linecap="round"
            stroke-linejoin="round"
            data-test="enlace-unifilar-dinamico"
          />
        </g>

        <!-- 2. Barras Colectoras (TGBT / Nodos con barra) -->
        <g v-for="nodo in nodosConBarra" :key="'barra-' + nodo.id">
          <line
            :x1="nodo.barra!.xInicio"
            :y1="nodo.barra!.y"
            :x2="nodo.barra!.xFin"
            :y2="nodo.barra!.y"
            stroke="#0284c7"
            stroke-width="5"
            stroke-linecap="round"
            data-test="barra-colectora-dinamica"
          />
          <circle :cx="nodo.posicion.x" :cy="nodo.barra!.y" r="4.5" fill="#0284c7" />
        </g>

        <!-- 3. Nodos Eléctricos Dinámicos -->
        <g
          v-for="nodo in unifilarStore.layout2D.nodos"
          :key="nodo.id"
          data-test="nodo-unifilar-dinamico"
          role="button"
          tabindex="0"
          :aria-pressed="nodoSeleccionadoId === nodo.id"
          class="nodo-unifilar cursor-pointer"
          @keydown.enter.prevent="emit('select-node', nodo.id)"
          @keydown.space.prevent="emit('select-node', nodo.id)"
          @click="emit('select-node', nodo.id)"
        >
          <!-- Acometida MT Dinámica -->
          <SimboloAcometidaMT
            v-if="nodo.tipo === 'acometida'"
            :x="nodo.posicion.x"
            :y="nodo.posicion.y"
            :nombre="nodo.nombre"
            :tension-v="nodo.tension_nominal_V ?? undefined"
            :activo="nodoSeleccionadoId === nodo.id"
          />

          <!-- Transformador Dinámico (Estándar o Pasante) -->
          <SimboloTrafo
            v-else-if="nodo.tipo === 'transformador' || nodo.es_pasante"
            :x="nodo.posicion.x"
            :y="nodo.posicion.y"
            :nombre="nodo.nombre"
            :info="trafoInfoDeNodo(nodo)"
            :activo="nodoSeleccionadoId === nodo.id"
          />

          <!-- Nodo Genérico / Tablero / Carga Dinámico -->
          <g v-else>
            <!-- Interruptor de Cabecera Embebido en Nodo -->
            <g
              v-if="nodo.interruptor_cabecera"
              data-test="interruptor-cabecera-nodo"
              class="cursor-pointer"
              @click.stop="emit('select-node', nodo.id)"
            >
              <SimboloInterruptor
                :x="nodo.posicion.x"
                :y="nodo.posicion.y - Math.round(nodo.dimensiones.alto / 2) - 22"
                :tag="nodo.interruptor_cabecera.tag"
                :estado="parsearEstadoInterruptor(nodo.interruptor_cabecera.estado)"
                :in-a="nodo.interruptor_cabecera.in_a ?? undefined"
                :activo="nodoSeleccionadoId === nodo.id"
              />
            </g>
            <rect
              :x="nodo.posicion.x - Math.round(nodo.dimensiones.ancho / 2)"
              :y="nodo.posicion.y - Math.round(nodo.dimensiones.alto / 2)"
              :width="nodo.dimensiones.ancho"
              :height="nodo.dimensiones.alto"
              rx="8"
              class="transition-colors"
              :class="
                nodoSeleccionadoId === nodo.id
                  ? 'fill-sky-500/20 stroke-sky-500 stroke-2'
                  : 'fill-dm-surface-0 stroke-dm-text-0/20 hover:stroke-dm-text-0/40'
              "
            />
            <text
              :x="nodo.posicion.x"
              :y="nodo.posicion.y - 4"
              text-anchor="middle"
              class="fill-dm-text-0 text-[11px] font-semibold"
            >
              {{ recortarEtiqueta(nodo.nombre) }}
              <title>{{ nodo.nombre }}</title>
            </text>
            <text
              :x="nodo.posicion.x"
              :y="nodo.posicion.y + 12"
              text-anchor="middle"
              class="fill-dm-text-muted text-[9px] tracking-wide"
            >
              {{ ETIQUETA_TIPO[nodo.tipo] }}
              {{ nodo.nivel_tension ? '· ' + nodo.nivel_tension : '' }}
            </text>
          </g>
        </g>
      </g>
    </svg>
  </div>
</template>

<style scoped>
.nodo-unifilar:focus-visible {
  outline: 3px solid var(--color-dm-primary);
  outline-offset: 4px;
}
</style>
