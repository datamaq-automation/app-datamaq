<script setup lang="ts">
import { computed } from 'vue'

import type { DiagnosticoFasorial } from '@/core/schemas/diagnosticoFasorial'
import {
  formatearMedicion,
  presentarEstadoTi,
  presentarRotacion,
  presentarSecuencia,
  type Tono,
} from '@/features/telemetria/dominio/diagnosticoFasorial'

const props = defineProps<{
  diagnostico: DiagnosticoFasorial
}>()

const CLASES_BADGE: Record<Tono, string> = {
  correcto: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-400',
  falla: 'border-red-500/30 bg-red-500/10 text-red-400',
  advertencia: 'border-dm-warning/30 bg-dm-warning/10 text-dm-warning',
  invertido: 'border-rose-500/30 bg-rose-500/10 text-rose-400',
  neutro: 'border-dm-text-0/20 bg-dm-surface-1/40 text-dm-text-muted',
}

const CLASES_CELDA: Record<Tono, string> = {
  correcto: 'bg-emerald-500/20 text-emerald-400',
  falla: 'bg-red-500/20 text-red-400',
  advertencia: 'bg-dm-warning/20 text-dm-warning',
  invertido: 'bg-rose-500/20 text-rose-400',
  neutro: 'bg-dm-surface-1/60 text-dm-text-muted',
}

const badges = computed(() => [
  { id: 'badge-secuencia', ...presentarSecuencia(props.diagnostico.secuencia_fases) },
  { id: 'badge-rotacion', ...presentarRotacion(props.diagnostico.rotacion_correcta) },
])

const CENTRO = 150
const LONGITUD_V = 95
const LONGITUD_I = 70

function calcularPunta(anguloGrados: number, longitud: number) {
  const rad = (anguloGrados * Math.PI) / 180
  return {
    x: CENTRO + longitud * Math.cos(rad),
    y: CENTRO - longitud * Math.sin(rad),
  }
}

const puntaVR = computed(() =>
  calcularPunta(props.diagnostico.fases.R.angulo_fasorial_grados ?? 0, LONGITUD_V),
)
const puntaVS = computed(() =>
  calcularPunta(props.diagnostico.fases.S.angulo_fasorial_grados ?? 0, LONGITUD_V),
)
const puntaVT = computed(() =>
  calcularPunta(props.diagnostico.fases.T.angulo_fasorial_grados ?? 0, LONGITUD_V),
)

// Vectores de corriente calculados con desfase relativo según factor de potencia / convención
const puntaIR = computed(() =>
  calcularPunta((props.diagnostico.fases.R.angulo_fasorial_grados ?? 0) - 20, LONGITUD_I),
)
const puntaIS = computed(() =>
  calcularPunta((props.diagnostico.fases.S.angulo_fasorial_grados ?? 0) - 20, LONGITUD_I),
)
const puntaIT = computed(() =>
  calcularPunta((props.diagnostico.fases.T.angulo_fasorial_grados ?? 0) - 20, LONGITUD_I),
)

const fasesConTcInvertido = computed(() => {
  const invertidas: string[] = []
  if (props.diagnostico.fases.R.tc_invertido_180) invertidas.push('Fase R')
  if (props.diagnostico.fases.S.tc_invertido_180) invertidas.push('Fase S')
  if (props.diagnostico.fases.T.tc_invertido_180) invertidas.push('Fase T')
  return invertidas
})

const fasesArray = computed(() => [
  {
    clave: 'R',
    nombre: 'Fase R (Marrón)',
    etiquetaNoCromatica: '[R / L1]',
    datos: props.diagnostico.fases.R,
    estado: presentarEstadoTi(props.diagnostico.fases.R),
    color: '#B45309',
  },
  {
    clave: 'S',
    nombre: 'Fase S (Negro)',
    etiquetaNoCromatica: '[S / L2]',
    datos: props.diagnostico.fases.S,
    estado: presentarEstadoTi(props.diagnostico.fases.S),
    color: '#6B7280',
  },
  {
    clave: 'T',
    nombre: 'Fase T (Rojo)',
    etiquetaNoCromatica: '[T / L3]',
    datos: props.diagnostico.fases.T,
    estado: presentarEstadoTi(props.diagnostico.fases.T),
    color: '#DC2626',
  },
])

const fallaInstalacionTIs = computed(() => {
  const { R, S, T } = props.diagnostico.fases
  return [R, S, T].some(
    (f) => (f.estado_ti && f.estado_ti.includes('DUPLICADO')) || f.estado_ti === 'DESCONECTADO',
  )
})

const detallesFallasTIs = computed(() => {
  const detalles: string[] = []
  const { R, S, T } = props.diagnostico.fases
  if (R.estado_ti && R.estado_ti.includes('DUPLICADO'))
    detalles.push(
      'Canal R: TI montado sobre conductor físico de otra fase. FP y potencia de Fase R no son representativos.',
    )
  if (S.estado_ti && S.estado_ti.includes('DUPLICADO'))
    detalles.push(
      'Canal S: TI montado sobre conductor físico de otra fase. FP y potencia de Fase S no son representativos.',
    )
  if (T.estado_ti && T.estado_ti.includes('DUPLICADO'))
    detalles.push(
      'Canal T: TI montado sobre conductor físico de otra fase. FP y potencia de Fase T no son representativos.',
    )
  if (R.estado_ti === 'DESCONECTADO')
    detalles.push('Canal R: Sin corriente medida. Verificar conexión del secundario del TI.')
  if (S.estado_ti === 'DESCONECTADO')
    detalles.push('Canal S: Sin corriente medida. Verificar conexión del secundario del TI.')
  if (T.estado_ti === 'DESCONECTADO')
    detalles.push('Canal T: Sin corriente medida. Verificar conexión del secundario del TI.')
  return detalles
})
</script>

<template>
  <div
    data-test="card-diagnostico-fasorial"
    class="rounded-2xl border border-dm-text-0/10 bg-dm-surface-0/80 p-5 shadow-lg backdrop-blur sm:p-6"
  >
    <!-- Encabezado y badges de estado -->
    <div
      class="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-dm-text-0/10 pb-4"
    >
      <div>
        <h3 class="text-base font-bold text-dm-text-0">Diagnóstico Fasorial y Rotación</h3>
        <p class="text-xs text-dm-text-muted">
          Comprobación vectorial de secuencia de fases y polaridad de transformadores de corriente
        </p>
      </div>

      <div class="flex flex-wrap items-center gap-2">
        <!-- Badges de secuencia de fases y de asociación de TIs -->
        <span
          v-for="badge in badges"
          :key="badge.id"
          :data-test="badge.id"
          class="inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold"
          :class="[CLASES_BADGE[badge.tono], { 'animate-pulse': badge.tono === 'falla' }]"
        >
          <span class="h-2 w-2 rounded-full bg-current" />
          <span>{{ badge.texto }}</span>
        </span>

        <!-- Badge de alerta TC invertido si corresponde -->
        <span
          v-if="fasesConTcInvertido.length > 0"
          data-test="alerta-tc-invertido"
          class="inline-flex items-center gap-1.5 rounded-full border border-dm-warning/30 bg-dm-warning/10 px-3 py-1 text-xs font-semibold text-dm-warning"
        >
          <svg class="h-3.5 w-3.5" viewBox="0 0 20 20" fill="currentColor">
            <path
              fill-rule="evenodd"
              d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z"
              clip-rule="evenodd"
            />
          </svg>
          <span>TC Invertido (180°): {{ fasesConTcInvertido.join(', ') }}</span>
        </span>
      </div>
    </div>

    <!-- Banner de falla de TIs -->
    <div
      v-if="fallaInstalacionTIs"
      data-test="banner-falla-tis"
      class="mb-4 rounded-xl border border-dm-warning/40 bg-dm-warning/10 p-3"
    >
      <div class="flex items-start gap-2.5">
        <svg
          class="mt-0.5 h-4 w-4 shrink-0 text-dm-warning"
          viewBox="0 0 20 20"
          fill="currentColor"
          aria-hidden="true"
        >
          <path
            fill-rule="evenodd"
            d="M8.485 2.495c.673-1.167 2.357-1.167 3.03 0l6.28 10.875c.673 1.167-.17 2.625-1.516 2.625H3.72c-1.347 0-2.189-1.458-1.515-2.625L8.485 2.495zM10 5a.75.75 0 01.75.75v3.5a.75.75 0 01-1.5 0v-3.5A.75.75 0 0110 5zm0 9a1 1 0 100-2 1 1 0 000 2z"
            clip-rule="evenodd"
          />
        </svg>
        <div>
          <p class="text-xs font-bold text-dm-warning">
            ⚠️ Instalación con falla de TIs — Datos parcialmente válidos
          </p>
          <ul class="mt-1 space-y-0.5">
            <li
              v-for="(detalle, i) in detallesFallasTIs"
              :key="i"
              data-test="detalle-falla-ti"
              class="text-[11px] text-dm-warning"
            >
              {{ detalle }}
            </li>
          </ul>
        </div>
      </div>
    </div>

    <!-- Contenido principal: Rosa de fasores y tabla de métricas -->
    <div class="grid grid-cols-1 items-center gap-6 lg:grid-cols-12">
      <!-- Diagrama Fasorial SVG (Rosa polar) -->
      <div class="flex justify-center lg:col-span-5">
        <svg
          class="rosa-fasores h-64 w-64 select-none drop-shadow-md"
          viewBox="0 0 300 300"
          role="img"
          aria-label="Rosa de fasores trifásicos"
        >
          <!-- Definición de marcadores de flecha para vectores -->
          <defs>
            <marker
              id="flecha-r"
              viewBox="0 0 10 10"
              refX="7"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto"
            >
              <path d="M 0 1.5 L 8 5 L 0 8.5 z" fill="#B45309" />
            </marker>
            <marker
              id="flecha-s"
              viewBox="0 0 10 10"
              refX="7"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto"
            >
              <path d="M 0 1.5 L 8 5 L 0 8.5 z" fill="#6B7280" />
            </marker>
            <marker
              id="flecha-t"
              viewBox="0 0 10 10"
              refX="7"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto"
            >
              <path d="M 0 1.5 L 8 5 L 0 8.5 z" fill="#DC2626" />
            </marker>
          </defs>

          <!-- Círculos concéntricos de escala polar -->
          <circle
            cx="150"
            cy="150"
            r="105"
            fill="none"
            stroke="currentColor"
            class="text-dm-text-0/10"
            stroke-width="1"
          />
          <circle
            cx="150"
            cy="150"
            r="70"
            fill="none"
            stroke="currentColor"
            class="text-dm-text-0/10"
            stroke-width="1"
          />
          <circle
            cx="150"
            cy="150"
            r="35"
            fill="none"
            stroke="currentColor"
            class="text-dm-text-0/10"
            stroke-width="1"
          />

          <!-- Ejes cartesianos y guías angulares -->
          <line
            x1="15"
            y1="150"
            x2="285"
            y2="150"
            stroke="currentColor"
            class="text-dm-text-0/10"
            stroke-width="1"
            stroke-dasharray="3 3"
          />
          <line
            x1="150"
            y1="15"
            x2="150"
            y2="285"
            stroke="currentColor"
            class="text-dm-text-0/10"
            stroke-width="1"
            stroke-dasharray="3 3"
          />

          <!-- Etiquetas angulares cardinales -->
          <text x="288" y="154" class="fill-dm-text-muted text-[10px]" text-anchor="start">0°</text>
          <text x="150" y="12" class="fill-dm-text-muted text-[10px]" text-anchor="middle">
            90°
          </text>
          <text x="12" y="154" class="fill-dm-text-muted text-[10px]" text-anchor="end">180°</text>
          <text x="150" y="296" class="fill-dm-text-muted text-[10px]" text-anchor="middle">
            270°
          </text>

          <!-- Vectores de Corriente I (Líneas punteadas) -->
          <line
            data-test="fasor-i-r"
            x1="150"
            y1="150"
            :x2="puntaIR.x"
            :y2="puntaIR.y"
            stroke="#B45309"
            stroke-width="1.8"
            stroke-dasharray="4 2"
            opacity="0.8"
          />
          <line
            data-test="fasor-i-s"
            x1="150"
            y1="150"
            :x2="puntaIS.x"
            :y2="puntaIS.y"
            stroke="#6B7280"
            stroke-width="1.8"
            stroke-dasharray="4 2"
            opacity="0.8"
          />
          <line
            data-test="fasor-i-t"
            x1="150"
            y1="150"
            :x2="puntaIT.x"
            :y2="puntaIT.y"
            stroke="#DC2626"
            stroke-width="1.8"
            stroke-dasharray="4 2"
            opacity="0.8"
          />

          <!-- Vectores de Tensión V (Líneas sólidas con flecha) -->
          <line
            data-test="fasor-v-r"
            x1="150"
            y1="150"
            :x2="puntaVR.x"
            :y2="puntaVR.y"
            stroke="#B45309"
            stroke-width="2.5"
            marker-end="url(#flecha-r)"
          />
          <line
            data-test="fasor-v-s"
            x1="150"
            y1="150"
            :x2="puntaVS.x"
            :y2="puntaVS.y"
            stroke="#6B7280"
            stroke-width="2.5"
            marker-end="url(#flecha-s)"
          />
          <line
            data-test="fasor-v-t"
            x1="150"
            y1="150"
            :x2="puntaVT.x"
            :y2="puntaVT.y"
            stroke="#DC2626"
            stroke-width="2.5"
            marker-end="url(#flecha-t)"
          />

          <!-- Centro polar -->
          <circle cx="150" cy="150" r="3" class="fill-dm-text-0" />
        </svg>
      </div>

      <!-- Métricas tabulares y alertas fasoriales -->
      <div class="space-y-4 lg:col-span-7">
        <div class="overflow-x-auto" tabindex="0" role="region" aria-label="Ángulos por fase">
          <table class="w-full text-left text-xs text-dm-text-0">
            <thead>
              <tr class="border-b border-dm-text-0/10 text-dm-text-muted">
                <th class="py-2 pr-3 font-semibold">Fase</th>
                <th class="py-2 px-2 font-semibold">Tensión (V)</th>
                <th class="py-2 px-2 font-semibold">Corriente (A)</th>
                <th class="py-2 px-2 font-semibold">FP</th>
                <th class="py-2 px-2 font-semibold">Ángulo (°)</th>
                <th class="py-2 pl-2 font-semibold">TC</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-dm-text-0/5">
              <tr
                v-for="fase in fasesArray"
                :key="fase.clave"
                :data-test="`fila-fase-${fase.clave}`"
                class="hover:bg-dm-surface-1/40"
              >
                <td class="py-2 pr-3 font-bold flex items-center gap-1.5">
                  <span
                    class="h-2.5 w-2.5 rounded-full"
                    :style="{ backgroundColor: fase.color }"
                  ></span>
                  <span>{{ fase.clave }}</span>
                  <span
                    :data-test="`glifo-fase-${fase.clave}`"
                    class="font-mono text-[11px] font-bold text-dm-text-muted"
                  >
                    {{ fase.etiquetaNoCromatica }}
                  </span>
                </td>
                <td class="py-2 px-2 font-mono">
                  {{ formatearMedicion(fase.datos.tension_v, 1) }}
                </td>
                <td class="py-2 px-2 font-mono">
                  {{ formatearMedicion(fase.datos.corriente_a, 1) }}
                </td>
                <td class="py-2 px-2 font-mono">
                  {{ formatearMedicion(fase.datos.factor_potencia, 2) }}
                </td>
                <td class="py-2 px-2 font-mono">
                  {{ formatearMedicion(fase.datos.angulo_fasorial_grados, 1, '°') }}
                </td>
                <td class="py-2 pl-2">
                  <span
                    :data-test="`estado-ti-${fase.clave}`"
                    class="rounded px-1.5 py-0.5 text-[10px] font-bold"
                    :class="CLASES_CELDA[fase.estado.tono]"
                  >
                    {{ fase.estado.texto }}
                  </span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <!-- Lista de alertas fasoriales -->
        <div
          v-if="(diagnostico.alertas_fasoriales?.length ?? 0) > 0"
          class="rounded-xl border border-dm-text-0/10 bg-dm-surface-1/40 p-3"
        >
          <span class="text-[11px] font-bold uppercase tracking-wider text-dm-text-muted"
            >Observaciones de Diagnóstico</span
          >
          <ul data-test="lista-alertas-fasoriales" class="mt-1.5 space-y-1">
            <li
              v-for="(alerta, idx) in diagnostico.alertas_fasoriales"
              :key="idx"
              data-test="item-alerta-fasorial"
              class="flex items-start gap-2 text-xs text-dm-text-0"
            >
              <span
                class="mt-1 h-1.5 w-1.5 shrink-0 rounded-full"
                :class="alerta.includes('CRÍTICO') ? 'bg-red-500' : 'bg-dm-warning'"
              ></span>
              <span>{{ alerta }}</span>
            </li>
          </ul>
        </div>
      </div>
    </div>
  </div>
</template>
