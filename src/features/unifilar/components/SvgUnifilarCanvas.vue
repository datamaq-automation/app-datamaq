<script setup lang="ts">
import { computed, ref, onMounted } from 'vue'
import type {
  EstadoInterruptor,
  ModoVisualizacionUnifilar,
  TopologiaUnifilar,
} from '@/features/unifilar/types/unifilar'
import type { NodoLayout2D } from '@/features/unifilar/dominio/layoutUnifilar'
import type { TrafoInfo } from '@/shared/electrotecnia/tipos'
import NodoAlimentador from '@/features/unifilar/components/NodoAlimentador.vue'
import SimboloAcometidaMT from '@/shared/ui/electrotecnia/SimboloAcometidaMT.vue'
import SimboloBarraColectora from '@/features/unifilar/components/SimboloBarraColectora.vue'
import SimboloCapacitor from '@/features/unifilar/components/SimboloCapacitor.vue'
import SimboloInterruptor from '@/features/unifilar/components/SimboloInterruptor.vue'
import SimboloTrafo from '@/shared/ui/electrotecnia/SimboloTrafo.vue'
import { useSvgPanZoom } from '@/features/unifilar/composables/useSvgPanZoom'
import { useUnifilarStore } from '@/features/unifilar/stores/unifilar'

const props = defineProps<{
  topologia: TopologiaUnifilar
  modo: ModoVisualizacionUnifilar
  nodoSeleccionadoId?: string | null
}>()

const emit = defineEmits<{
  (e: 'select-node', id: string): void
}>()

const svgRef = ref<SVGSVGElement | null>(null)
const unifilarStore = useUnifilarStore()

const nodosConBarra = computed(() => unifilarStore.layout2D.nodos.filter((n) => Boolean(n.barra)))

function trafoInfoDeNodo(nodo: NodoLayout2D): TrafoInfo | undefined {
  if (!nodo.metadatos_placa) return props.topologia.trafo
  const p = nodo.metadatos_placa
  return {
    tag: nodo.nombre,
    potencia_kVA:
      typeof p.potencia_nominal_kva === 'number'
        ? p.potencia_nominal_kva
        : props.topologia.trafo.potencia_kVA,
    tension_primaria_V: props.topologia.trafo.tension_primaria_V,
    tension_secundaria_V: props.topologia.trafo.tension_secundaria_V,
    ucc_porcentaje:
      typeof p.vsc_porcentaje === 'number'
        ? p.vsc_porcentaje
        : props.topologia.trafo.ucc_porcentaje,
    grupo_conexion:
      typeof p.grupo_conexion === 'string'
        ? p.grupo_conexion
        : props.topologia.trafo.grupo_conexion,
    regimen_neutro: props.topologia.trafo.regimen_neutro,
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
  onWheel,
} = useSvgPanZoom({
  baseWidth: 1100,
  baseHeight: 680,
  minZoom: 0.5,
  maxZoom: 3.0,
  // En pantallas angostas el ancho real limita la escala visual a ~0.3x (viewBox panorámico
  // 1100x680 dentro de un contenedor angosto) volviendo el texto ilegible; arrancar más cerca
  // compensa eso. En pantallas anchas, zoom 1.2 centra y amplifica manteniendo todo visible.
  initialZoom: typeof window !== 'undefined' && window.innerWidth < 640 ? 2 : 1.2,
  // Contenido distribuido desde y≈50 (acometida) hasta y≈355 (TGBTs)
  // Centro vertical del contenido: (50 + 355) / 2 ≈ 202.5
  contentCenterY: 202.5,
})

onMounted(() => {
  setSvgElement(svgRef.value)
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

      <!-- CONTENIDO DEL ESQUEMA UNIFILAR DINÁMICO (Layout 2D) -->
      <g v-if="unifilarStore.layout2D.nodos.length > 0">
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
          class="cursor-pointer transition-transform duration-150 hover:scale-105"
          @click="emit('select-node', nodo.id)"
        >
          <!-- Acometida MT Dinámica -->
          <SimboloAcometidaMT
            v-if="nodo.tipo === 'acometida'"
            :x="nodo.posicion.x"
            :y="nodo.posicion.y"
            :tension-v="topologia.tension_mt_V"
            :frecuencia-hz="topologia.frecuencia_hz"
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
              {{ nodo.nombre }}
            </text>
            <text
              :x="nodo.posicion.x"
              :y="nodo.posicion.y + 12"
              text-anchor="middle"
              class="fill-dm-text-muted text-[9px] uppercase tracking-wider"
            >
              {{ nodo.tipo }} {{ nodo.nivel_tension ? '· ' + nodo.nivel_tension : '' }}
            </text>
          </g>
        </g>
      </g>

      <!-- FALLBACK: Topología semilla fija Garín (Centro X = 550) -->
      <g v-else>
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
