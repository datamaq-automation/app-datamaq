<script setup lang="ts">
import { ref } from 'vue'
import type {
  ModoVisualizacionUnifilar,
  TopologiaUnifilar,
} from '@/features/unifilar/types/unifilar'
import NodoAlimentador from '@/features/unifilar/components/NodoAlimentador.vue'
import SimboloAcometidaMT from '@/features/unifilar/components/SimboloAcometidaMT.vue'
import SimboloBarraColectora from '@/features/unifilar/components/SimboloBarraColectora.vue'
import SimboloCapacitor from '@/features/unifilar/components/SimboloCapacitor.vue'
import SimboloInterruptor from '@/features/unifilar/components/SimboloInterruptor.vue'
import SimboloTrafo from '@/features/unifilar/components/SimboloTrafo.vue'
import { useSvgPanZoom } from '@/features/unifilar/composables/useSvgPanZoom'
import { useUnifilarStore } from '@/features/unifilar/stores/unifilar'

defineProps<{
  topologia: TopologiaUnifilar
  modo: ModoVisualizacionUnifilar
  nodoSeleccionadoId?: string | null
}>()

const emit = defineEmits<{
  (e: 'select-node', id: string): void
}>()

const svgRef = ref<SVGSVGElement | null>(null)
const unifilarStore = useUnifilarStore()

const {
  viewBoxStr,
  isDragging,
  zoomIn,
  zoomOut,
  resetView,
  onMouseDown,
  onMouseMove,
  onMouseUp,
  onWheel,
} = useSvgPanZoom({
  baseWidth: 1100,
  baseHeight: 680,
  minZoom: 0.5,
  maxZoom: 3.0,
  // En pantallas angostas el ancho real limita la escala visual a ~0.3x (viewBox panorámico
  // 1100x680 dentro de un contenedor angosto) volviendo el texto ilegible; arrancar más cerca
  // compensa eso. El usuario panea con los controles existentes para ver el resto.
  initialZoom: typeof window !== 'undefined' && window.innerWidth < 640 ? 2 : 1,
})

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
      :class="isDragging ? 'cursor-grabbing' : 'cursor-grab'"
      :viewBox="viewBoxStr"
      preserveAspectRatio="xMidYMid meet"
      data-test="svg-unifilar-canvas"
      @mousedown="onMouseDown"
      @mousemove="onMouseMove($event, svgRef)"
      @mouseup="onMouseUp"
      @mouseleave="onMouseUp"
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

      <!-- CONTENIDO DEL ESQUEMA UNIFILAR (Centro X = 550) -->
      <g>
        <!-- 1. Acometida MT (13.2 kV) -->
        <SimboloAcometidaMT
          :x="550"
          :y="50"
          :tension-v="topologia.tension_mt_V"
          :frecuencia-hz="topologia.frecuencia_hz"
          :activo="nodoSeleccionadoId === 'acometida'"
          @click="emit('select-node', 'acometida')"
        />

        <!-- Conector MT: Acometida -> Trafo -->
        <line x1="550" y1="85" x2="550" y2="115" stroke="#f59e0b" stroke-width="2.5" />

        <!-- 2. Transformador Principal MT/BT (Dyn11) -->
        <SimboloTrafo
          :x="550"
          :y="160"
          :info="topologia.trafo"
          :activo="nodoSeleccionadoId === 'trafo'"
          @click="emit('select-node', 'trafo')"
        />

        <!-- Conector BT: Trafo -> Interruptor General Q0 -->
        <line x1="550" y1="205" x2="550" y2="230" stroke="#0284c7" stroke-width="2.5" />

        <!-- 3. Interruptor General de Cabecera (Q0 - ACB) -->
        <SimboloInterruptor
          :x="550"
          :y="255"
          :estado="topologia.interruptor_general.estado"
          :tag="topologia.interruptor_general.tag"
          :in-a="topologia.interruptor_general.in_A"
          :activo="nodoSeleccionadoId === 'tgbt'"
          @click="emit('select-node', 'tgbt')"
        />

        <!-- Conector BT: Q0 -> Barra Principal TGBT -->
        <line x1="550" y1="280" x2="550" y2="330" stroke="#0284c7" stroke-width="3" />
        <circle cx="550" cy="330" r="4" fill="#0284c7" />

        <!-- 4. Barra Colectora Principal TGBT (Horizontal) -->
        <SimboloBarraColectora
          :x="550"
          :y="330"
          :ancho="900"
          :info="topologia.tgbt"
          :activo="nodoSeleccionadoId === 'tgbt'"
          @click="emit('select-node', 'tgbt')"
        />

        <!-- 5. Derivación: Banco de Capacitores (X = 140) -->
        <SimboloCapacitor
          :x="140"
          :y="355"
          :info="topologia.banco_capacitores"
          :activo="nodoSeleccionadoId === 'capacitor'"
          @click="emit('select-node', 'capacitor')"
        />

        <!-- 6. Derivaciones: Alimentadores Seccionales (X = 345, 550, 755, 960) -->
        <g v-for="(alim, index) in unifilarStore.alimentadoresConTelemetria" :key="alim.id">
          <NodoAlimentador
            :x="345 + index * 205"
            :y="355"
            :alimentador="alim"
            :modo="modo"
            :telemetria="alim.telemetria_en_vivo"
            :activo="nodoSeleccionadoId === alim.id"
            @click="emit('select-node', alim.id)"
          />
        </g>
      </g>
    </svg>
  </div>
</template>
