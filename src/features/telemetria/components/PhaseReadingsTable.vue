<script setup lang="ts">
import { computed, ref, watch } from 'vue'

import type { NodoResumen } from '@/core/types/plantaUnifilar'
import type { LecturaInstantanea } from '@/core/types/telemetria'
import IndicadorRangoCosPhi from '@/features/telemetria/components/IndicadorRangoCosPhi.vue'
import SparklineTendencia from '@/features/telemetria/components/SparklineTendencia.vue'
import { esCargaStandby } from '@/features/telemetria/dominio/calidadEnergia'
import { esMagnitudLinea } from '@/features/telemetria/dominio/tensionCanonica'
import {
  esInstalacionMonofasica,
  tieneTiInstalado as tieneTiInstaladoEnFases,
} from '@/features/telemetria/dominio/configuracionFases'
import { caracterReactivo } from '@/shared/electrotecnia/potencia'
import {
  formatearAmperaje,
  formatearFactorPotencia,
  formatearPotencia,
  formatearPotenciaReactiva,
  formatearTension,
  formatearTensionNeutro,
} from '@/shared/utils/format'

const props = defineProps<{
  instantanea: LecturaInstantanea | null
  fasesConTi?: string | null
  resumenNodo?: NodoResumen | null
  historialPotenciaActiva?: number[]
  historialFactorPotencia?: number[]
}>()

const bufferPotenciaInterno = ref<number[]>([])
const bufferCosPhiInterno = ref<number[]>([])

watch(
  () => props.instantanea,
  (nueva) => {
    if (!nueva) return
    const potenciaVal =
      nueva.potencia_activa_total_W ??
      (nueva as unknown as { potencia_activa_total_w?: number }).potencia_activa_total_w
    if (typeof potenciaVal === 'number' && !Number.isNaN(potenciaVal)) {
      bufferPotenciaInterno.value = [...bufferPotenciaInterno.value.slice(-19), potenciaVal]
    }
    if (nueva.factor_potencia_total !== null && nueva.factor_potencia_total !== undefined) {
      bufferCosPhiInterno.value = [
        ...bufferCosPhiInterno.value.slice(-19),
        nueva.factor_potencia_total,
      ]
    }
  },
  { immediate: true },
)

const historialPotencia = computed(() =>
  props.historialPotenciaActiva && props.historialPotenciaActiva.length > 0
    ? props.historialPotenciaActiva
    : bufferPotenciaInterno.value,
)

const historialCosPhi = computed(() =>
  props.historialFactorPotencia && props.historialFactorPotencia.length > 0
    ? props.historialFactorPotencia
    : bufferCosPhiInterno.value,
)

function tieneTiInstalado(faseLetra: 'R' | 'S' | 'T'): boolean {
  return tieneTiInstaladoEnFases(props.fasesConTi, faseLetra)
}

function obtenerTipoReactiva(
  phiGrados: number | null | undefined,
  qVar: number | null | undefined,
): 'Ind.' | 'Cap.' | null {
  const caracter = caracterReactivo(phiGrados, qVar)
  if (caracter === null) return null
  return caracter === 'inductivo' ? 'Ind.' : 'Cap.'
}

// Medidor monofásico (domiciliario): un único conductor con TI instalado (p.ej. fasesConTi='R').
// En ese caso las filas S, T y N, la columna "Fase" y el consolidado 3Φ no aportan información
// y se ocultan por completo en lugar de mostrarse con el badge "Sin TI".
const esMonofasico = computed(() => esInstalacionMonofasica(props.fasesConTi))
const esLinea = computed(() => esMagnitudLinea(props.resumenNodo?.magnitud_tension_canonica))
const diagnostico = computed(() => props.instantanea?.diagnostico_instalacion ?? null)

const filas = computed(() => {
  const r = props.instantanea?.fase_r
  const s = props.instantanea?.fase_s
  const t = props.instantanea?.fase_t

  const tieneTiR = tieneTiInstalado('R')
  const tieneTiS = tieneTiInstalado('S')
  const tieneTiT = tieneTiInstalado('T')

  return [
    {
      nombre: 'R',
      etiqueta: esLinea.value ? 'R-S' : 'R',
      glifoFase: esLinea.value ? '[R-S / L1-L2]' : '[R / L1]',
      colorNombre: 'Marrón',
      badgeColor: 'bg-dm-fase-r/20 text-[#d97706] border-dm-fase-r/40',
      tension: esLinea.value
        ? formatearTension(props.resumenNodo?.agregado_por_fase?.tension_linea_rs_V ?? null)
        : formatearTension(r?.voltage_V ?? null),
      corriente: !tieneTiR ? '—' : formatearAmperaje(r?.current_A ?? null),
      potenciaActiva: !tieneTiR ? '—' : formatearPotencia(r?.net_active_power_W ?? null),
      potenciaReactiva: !tieneTiR
        ? '—'
        : formatearPotenciaReactiva(r?.net_reactive_power_VAR ?? null),
      factorPotencia: !tieneTiR ? '—' : formatearFactorPotencia(r?.power_factor ?? null),
      valorFp: !tieneTiR ? null : (r?.power_factor ?? null),
      phiGrados:
        !tieneTiR || r?.phi_grados === null || r?.phi_grados === undefined ? null : r.phi_grados,
      tipoReactiva: tieneTiR ? obtenerTipoReactiva(r?.phi_grados, r?.net_reactive_power_VAR) : null,
      anguloCorreccion: r?.angulo_correccion ?? null,
      esStandby: tieneTiR && esCargaStandby(r?.voltage_V, r?.current_A),
      sinTi: !tieneTiR,
      duplicadoConFase: r?.duplicado_con_fase ?? null,
    },
    {
      nombre: 'S',
      etiqueta: esLinea.value ? 'S-T' : 'S',
      glifoFase: esLinea.value ? '[S-T / L2-L3]' : '[S / L2]',
      colorNombre: 'Negro',
      badgeColor: 'bg-neutral-800 text-neutral-200 border-neutral-600',
      tension: esLinea.value
        ? formatearTension(props.resumenNodo?.agregado_por_fase?.tension_linea_st_V ?? null)
        : formatearTension(s?.voltage_V ?? null),
      corriente: !tieneTiS ? '—' : formatearAmperaje(s?.current_A ?? null),
      potenciaActiva: !tieneTiS ? '—' : formatearPotencia(s?.net_active_power_W ?? null),
      potenciaReactiva: !tieneTiS
        ? '—'
        : formatearPotenciaReactiva(s?.net_reactive_power_VAR ?? null),
      factorPotencia: !tieneTiS ? '—' : formatearFactorPotencia(s?.power_factor ?? null),
      valorFp: !tieneTiS ? null : (s?.power_factor ?? null),
      phiGrados:
        !tieneTiS || s?.phi_grados === null || s?.phi_grados === undefined ? null : s.phi_grados,
      tipoReactiva: tieneTiS ? obtenerTipoReactiva(s?.phi_grados, s?.net_reactive_power_VAR) : null,
      anguloCorreccion: s?.angulo_correccion ?? null,
      esStandby: tieneTiS && esCargaStandby(s?.voltage_V, s?.current_A),
      sinTi: !tieneTiS,
      duplicadoConFase: s?.duplicado_con_fase ?? null,
    },
    {
      nombre: 'T',
      etiqueta: esLinea.value ? 'T-R' : 'T',
      glifoFase: esLinea.value ? '[T-R / L3-L1]' : '[T / L3]',
      colorNombre: 'Rojo',
      badgeColor: 'bg-red-500/20 text-red-400 border-red-500/40',
      tension: esLinea.value
        ? formatearTension(props.resumenNodo?.agregado_por_fase?.tension_linea_tr_V ?? null)
        : formatearTension(t?.voltage_V ?? null),
      corriente: !tieneTiT ? '—' : formatearAmperaje(t?.current_A ?? null),
      potenciaActiva: !tieneTiT ? '—' : formatearPotencia(t?.net_active_power_W ?? null),
      potenciaReactiva: !tieneTiT
        ? '—'
        : formatearPotenciaReactiva(t?.net_reactive_power_VAR ?? null),
      factorPotencia: !tieneTiT ? '—' : formatearFactorPotencia(t?.power_factor ?? null),
      valorFp: !tieneTiT ? null : (t?.power_factor ?? null),
      phiGrados:
        !tieneTiT || t?.phi_grados === null || t?.phi_grados === undefined ? null : t.phi_grados,
      tipoReactiva: tieneTiT ? obtenerTipoReactiva(t?.phi_grados, t?.net_reactive_power_VAR) : null,
      anguloCorreccion: t?.angulo_correccion ?? null,
      esStandby: tieneTiT && esCargaStandby(t?.voltage_V, t?.current_A),
      sinTi: !tieneTiT,
      duplicadoConFase: t?.duplicado_con_fase ?? null,
    },
    {
      nombre: 'N',
      etiqueta: 'N',
      glifoFase: '[N]',
      colorNombre: 'Celeste (Neutro)',
      badgeColor: 'bg-sky-500/20 text-sky-400 border-sky-500/40',
      tension: formatearTensionNeutro(props.instantanea?.tension_neutro_estimada_V ?? null),
      corriente: formatearAmperaje(props.instantanea?.corriente_neutro_estimada_A ?? null),
      potenciaActiva: '—',
      potenciaReactiva: '—',
      factorPotencia: '—',
      valorFp: null,
      phiGrados: null,
      tipoReactiva: null,
      anguloCorreccion: null,
      esStandby: false,
      sinTi: false,
    },
  ]
})

// En monofásico solo se conserva la fila de la fase instalada: S, T y N no aportan información.
// En LINEA se oculta la fila de neutro (no aplica en tensiones compuestas).
const filasVisibles = computed(() => {
  const base = esLinea.value ? filas.value.filter((f) => f.nombre !== 'N') : filas.value
  return esMonofasico.value ? base.filter((f) => !f.sinTi && f.nombre !== 'N') : base
})

const tensionPromedio = computed(() => {
  const r = props.instantanea?.fase_r?.voltage_V
  const s = props.instantanea?.fase_s?.voltage_V
  const t = props.instantanea?.fase_t?.voltage_V
  const voltajes = [r, s, t].filter(
    (v): v is number => v !== null && v !== undefined && !Number.isNaN(v),
  )
  if (voltajes.length === 0) return null
  return voltajes.reduce((acc, curr) => acc + curr, 0) / voltajes.length
})

const potenciaActivaTotal = computed(() =>
  formatearPotencia(props.instantanea?.potencia_activa_total_W ?? null),
)

const potenciaReactivaTotal = computed(() =>
  formatearPotenciaReactiva(props.instantanea?.potencia_reactiva_total_VAR ?? null),
)

const factorPotenciaTotal = computed(() =>
  formatearFactorPotencia(props.instantanea?.factor_potencia_total ?? null),
)

const phiTotalGrados = computed(() => props.instantanea?.phi_total_grados ?? null)

const tipoReactivaTotal = computed(() =>
  obtenerTipoReactiva(phiTotalGrados.value, props.instantanea?.potencia_reactiva_total_VAR),
)

const copiado = ref(false)

function generarMarkdownTabla(): string {
  const encabezado: string[] = esMonofasico.value
    ? ['Tensión', 'Amperaje', 'Pot. Activa', 'Pot. Reactiva', 'FP']
    : ['Fase', 'Tensión', 'Amperaje', 'Pot. Activa', 'Pot. Reactiva', 'FP']

  const filas: string[][] = []

  for (const fila of filasVisibles.value) {
    let fpTexto = fila.factorPotencia
    if (fila.phiGrados !== null && fila.phiGrados !== undefined) {
      const signo = fila.phiGrados > 0 ? '+' : ''
      const sufijo = fila.tipoReactiva ? ` ${fila.tipoReactiva}` : ''
      fpTexto += ` (${signo}${fila.phiGrados}°${sufijo})`
    }
    if (fila.anguloCorreccion !== null && fila.anguloCorreccion !== undefined) {
      const signo = fila.anguloCorreccion > 0 ? '+' : ''
      fpTexto += ` SW ${signo}${fila.anguloCorreccion}°`
    }

    if (esMonofasico.value) {
      filas.push([
        fila.tension,
        fila.corriente,
        fila.potenciaActiva,
        fila.potenciaReactiva,
        fpTexto,
      ])
    } else {
      filas.push([
        fila.etiqueta,
        fila.tension,
        fila.corriente,
        fila.potenciaActiva,
        fila.potenciaReactiva,
        fpTexto,
      ])
    }
  }

  if (!esMonofasico.value && !esLinea.value) {
    let fpTotalTexto = factorPotenciaTotal.value
    if (phiTotalGrados.value !== null && phiTotalGrados.value !== undefined) {
      const signo = phiTotalGrados.value > 0 ? '+' : ''
      const sufijo = tipoReactivaTotal.value ? ` ${tipoReactivaTotal.value}` : ''
      fpTotalTexto += ` (${signo}${phiTotalGrados.value}°${sufijo})`
    }
    const tensionTot = formatearTension(tensionPromedio.value)
    filas.push([
      '3Φ',
      tensionTot,
      '—',
      potenciaActivaTotal.value,
      potenciaReactivaTotal.value,
      fpTotalTexto,
    ])
  }

  const todasLasFilas = [encabezado, ...filas]
  const numCols = encabezado.length
  const anchos = Array.from({ length: numCols }, (_, colIdx) =>
    Math.max(...todasLasFilas.map((f) => f[colIdx]?.length ?? 0), 3),
  )

  const formatearFila = (celdas: string[]) =>
    `| ${celdas.map((c, i) => c.padEnd(anchos[i] ?? 0)).join(' | ')} |`

  const filaSeparador = `| ${anchos
    .map((w) => {
      if (w <= 2) return ':--:'
      return `:${'-'.repeat(w - 2)}:`
    })
    .join(' | ')} |`

  const lineas = [formatearFila(encabezado), filaSeparador, ...filas.map((f) => formatearFila(f))]

  return lineas.join('\n')
}

async function copiarTablaMarkdown(): Promise<void> {
  try {
    const md = generarMarkdownTabla()
    await navigator.clipboard.writeText(md)
    copiado.value = true
    setTimeout(() => {
      copiado.value = false
    }, 2000)
  } catch (err) {
    console.error('Error al copiar la tabla en markdown:', err)
  }
}
</script>

<template>
  <div class="flex min-h-0 flex-col">
    <div
      v-if="diagnostico && diagnostico.estado_metrologico !== 'CONFIABLE'"
      data-test="banner-diagnostico-instalacion"
      class="mb-3 rounded-lg border border-amber-500/30 bg-amber-500/10 p-2.5 text-xs text-amber-200"
    >
      <div class="flex items-center gap-1.5 font-bold text-amber-300">
        <svg
          class="h-4 w-4 shrink-0 text-amber-400"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
        >
          <path
            stroke-linecap="round"
            stroke-linejoin="round"
            stroke-width="2"
            d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
          />
        </svg>
        <span>Estado de Instalación: {{ diagnostico.estado_metrologico }}</span>
      </div>
      <p v-if="diagnostico.potencia_estimada_simetrica_w" class="mt-1 text-dm-text-muted">
        Potencia simétrica estimada:
        <strong class="text-dm-text-0"
          >{{ Math.round(diagnostico.potencia_estimada_simetrica_w / 1000) }} kW</strong
        >
      </p>
      <p
        v-if="diagnostico.accion_correctiva_sugerida"
        class="mt-1 font-mono text-[11px] text-amber-300/90"
      >
        {{ diagnostico.accion_correctiva_sugerida }}
      </p>
    </div>

    <div class="mb-2 flex items-center justify-end">
      <button
        type="button"
        data-test="btn-copiar-tabla-md"
        class="inline-flex items-center gap-1.5 rounded border border-dm-text-0/20 bg-dm-surface-1/60 px-2 py-1 text-xs font-medium text-dm-text-muted hover:border-dm-primary/50 hover:bg-dm-surface-1 hover:text-dm-text-0 focus:outline-none transition-colors"
        title="Copiar tabla al portapapeles"
        @click="copiarTablaMarkdown"
      >
        <svg
          v-if="!copiado"
          class="h-3.5 w-3.5"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
        >
          <path
            stroke-linecap="round"
            stroke-linejoin="round"
            stroke-width="2"
            d="M8 5H6a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2v-1M8 5a2 2 0 002 2h2a2 2 0 002-2M8 5a2 2 0 012-2h2a2 2 0 012 2m0 0h2a2 2 0 012 2v3m2 4H10m0 0l3-3m-3 3l3 3"
          />
        </svg>
        <svg
          v-else
          class="h-3.5 w-3.5 text-emerald-400"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
        >
          <path
            stroke-linecap="round"
            stroke-linejoin="round"
            stroke-width="2"
            d="M5 13l4 4L19 7"
          />
        </svg>
        <span>{{ copiado ? '¡Copiado!' : 'Copiar' }}</span>
      </button>
    </div>

    <div
      class="marco-tabla overflow-x-auto"
      tabindex="0"
      role="region"
      aria-label="Mediciones por fase"
    >
      <table role="table" class="w-full min-w-105 text-center text-xs sm:text-sm">
        <thead role="rowgroup">
          <tr role="row" class="text-xs uppercase text-dm-text-muted">
            <th
              v-if="!esMonofasico"
              scope="col"
              role="columnheader"
              class="px-2 py-1 whitespace-nowrap"
            >
              Fase
            </th>
            <th scope="col" role="columnheader" class="px-2 py-1 whitespace-nowrap">Tensión</th>
            <th scope="col" role="columnheader" class="px-2 py-1 whitespace-nowrap">Amperaje</th>
            <th scope="col" role="columnheader" class="px-2 py-1 whitespace-nowrap">Pot. Activa</th>
            <th scope="col" role="columnheader" class="px-2 py-1 whitespace-nowrap">
              Pot. Reactiva
            </th>
            <th scope="col" role="columnheader" class="px-2 py-1 whitespace-nowrap">FP</th>
          </tr>
        </thead>
        <tbody role="rowgroup">
          <tr
            v-for="fila in filasVisibles"
            :key="fila.nombre"
            role="row"
            class="border-t border-dm-text-0/10"
          >
            <td
              v-if="!esMonofasico"
              role="cell"
              data-rotulo="Fase"
              class="px-2 py-2 whitespace-nowrap font-semibold text-dm-text-0"
            >
              <div class="flex flex-wrap items-center justify-center gap-x-1.5 gap-y-0.5">
                <span
                  :data-test="`badge-fase-${fila.nombre}`"
                  class="inline-flex h-5 w-5 items-center justify-center rounded-full border text-[11px] font-bold"
                  :class="fila.badgeColor"
                  :title="`Conductor ${fila.nombre} (${fila.colorNombre})`"
                >
                  {{ fila.etiqueta }}
                </span>
                <span
                  :data-test="`glifo-fase-${fila.nombre}`"
                  class="font-mono text-xs font-bold text-dm-text-0 tracking-tight"
                >
                  {{ fila.glifoFase }}
                </span>
              </div>
            </td>
            <td
              role="cell"
              data-rotulo="Tensión"
              :data-test="`tension-${fila.nombre}`"
              class="px-2 py-2 whitespace-nowrap font-bold text-dm-text-0 font-mono tabular-nums"
            >
              {{ fila.tension }}
            </td>
            <td
              role="cell"
              data-rotulo="Amperaje"
              class="px-2 py-2 whitespace-nowrap font-bold text-dm-text-0 font-mono tabular-nums"
            >
              <div class="flex flex-wrap items-center justify-center gap-x-1.5 gap-y-0.5">
                <span :data-test="`corriente-${fila.nombre}`">{{ fila.corriente }}</span>
                <span
                  v-if="fila.sinTi"
                  :data-test="`badge-sinti-${fila.nombre}`"
                  class="rounded bg-dm-text-muted/15 px-1.5 py-0.5 text-[10px] font-sans font-semibold text-dm-text-muted"
                  title="Transformador de corriente no instalado en esta fase"
                >
                  Sin TI
                </span>
                <span
                  v-else-if="fila.duplicadoConFase"
                  :data-test="`badge-duplicado-${fila.nombre}`"
                  class="rounded border border-amber-500/30 bg-amber-500/20 px-1.5 py-0.5 text-[10px] font-sans font-semibold text-amber-400"
                  :title="`Sensor toroidal del canal ${fila.nombre} está abrazando el conductor de Fase ${fila.duplicadoConFase}. El FP aparente no es confiable.`"
                >
                  ⚠️ TI en Fase {{ fila.duplicadoConFase }}
                </span>
                <span
                  v-else-if="fila.esStandby"
                  :data-test="`badge-standby-${fila.nombre}`"
                  class="rounded bg-dm-text-muted/15 px-1.5 py-0.5 text-[10px] font-sans font-semibold text-dm-text-muted"
                  title="Tensión nominal sin carga o TI en standby"
                >
                  Standby
                </span>
              </div>
            </td>
            <td
              role="cell"
              data-rotulo="Pot. Activa"
              :data-test="`potencia-activa-${fila.nombre}`"
              class="px-2 py-2 whitespace-nowrap font-bold text-dm-text-0 font-mono tabular-nums"
            >
              {{ fila.potenciaActiva }}
            </td>
            <td
              role="cell"
              data-rotulo="Pot. Reactiva"
              :data-test="`potencia-reactiva-${fila.nombre}`"
              class="px-2 py-2 whitespace-nowrap font-bold text-dm-text-0 font-mono tabular-nums"
            >
              {{ fila.potenciaReactiva }}
            </td>
            <td
              role="cell"
              data-rotulo="FP"
              :data-test="`factor-potencia-${fila.nombre}`"
              class="px-2 py-2 whitespace-nowrap font-bold text-dm-text-0 font-mono tabular-nums"
            >
              <div class="flex flex-wrap items-center justify-center gap-x-1.5 gap-y-0.5">
                <span>{{ fila.factorPotencia }}</span>
                <IndicadorRangoCosPhi
                  v-if="fila.valorFp !== null"
                  :valor="fila.valorFp"
                  :data-test="`indicador-cosphi-${fila.nombre}`"
                />
                <span
                  v-if="fila.phiGrados !== null"
                  :data-test="`phi-${fila.nombre}`"
                  class="text-[11px] font-normal text-dm-text-muted font-mono tabular-nums"
                  :title="`Ángulo de desfasaje tensión-corriente (ϕ): ${fila.phiGrados > 0 ? '+' : ''}${fila.phiGrados}°${fila.tipoReactiva ? ' ' + fila.tipoReactiva : ''}`"
                >
                  ({{ fila.phiGrados > 0 ? '+' : '' }}{{ fila.phiGrados }}°{{
                    fila.tipoReactiva ? ' ' : ''
                  }}<span
                    v-if="fila.tipoReactiva"
                    :data-test="`tipo-reactiva-${fila.nombre}`"
                    class="ml-0.5 font-sans"
                    >{{ fila.tipoReactiva }}</span
                  >)
                </span>
                <span
                  v-if="fila.anguloCorreccion !== null && fila.anguloCorreccion !== undefined"
                  :data-test="`badge-calibracion-sw-${fila.nombre}`"
                  class="ml-0.5 inline-flex items-center rounded border border-cyan-500/40 bg-cyan-500/15 px-1 py-0.5 text-[9px] font-sans font-semibold text-cyan-300"
                  :title="`Fase calibrada por software: ajuste fasorial de ${fila.anguloCorreccion > 0 ? '+' : ''}${fila.anguloCorreccion}°`"
                >
                  SW {{ fila.anguloCorreccion > 0 ? '+' : '' }}{{ fila.anguloCorreccion }}°
                </span>
              </div>
            </td>
          </tr>
        </tbody>
        <tfoot v-if="!esMonofasico && !esLinea" role="rowgroup">
          <tr role="row" class="border-t-2 border-dm-text-0/20 bg-dm-surface-1/40 font-bold">
            <td
              role="cell"
              data-rotulo="Fase"
              class="px-2 py-2 whitespace-nowrap font-semibold text-dm-text-0"
            >
              <div class="flex items-center justify-center">
                <span
                  data-test="badge-fase-total"
                  class="inline-flex h-5 w-6 items-center justify-center rounded border border-dm-primary/40 bg-dm-primary/15 text-[10px] font-extrabold text-dm-primary font-mono"
                  title="Consolidado Trifásico Total (3Φ)"
                >
                  3Φ
                </span>
              </div>
            </td>
            <td
              role="cell"
              data-rotulo="Tensión"
              data-test="tension-total"
              class="px-2 py-2 whitespace-nowrap font-bold text-dm-text-0 font-mono tabular-nums"
            >
              {{ formatearTension(tensionPromedio) }}
            </td>
            <td
              role="cell"
              data-rotulo="Amperaje"
              data-test="corriente-total"
              class="px-2 py-2 whitespace-nowrap font-normal text-dm-text-muted font-mono tabular-nums"
            >
              —
            </td>
            <td
              role="cell"
              data-rotulo="Pot. Activa"
              data-test="potencia-activa-total"
              class="px-2 py-2 whitespace-nowrap font-bold text-dm-primary font-mono tabular-nums text-base"
            >
              <div class="flex flex-wrap items-center justify-center gap-x-1.5 gap-y-0.5">
                <span>{{ potenciaActivaTotal }}</span>
                <SparklineTendencia
                  v-if="historialPotencia.length > 0"
                  :valores="historialPotencia"
                  etiqueta="Micro-tendencia de potencia activa total"
                  data-test="sparkline-potencia-total"
                />
              </div>
            </td>
            <td
              role="cell"
              data-rotulo="Pot. Reactiva"
              data-test="potencia-reactiva-total"
              class="px-2 py-2 whitespace-nowrap font-bold text-dm-text-0 font-mono tabular-nums"
            >
              {{ potenciaReactivaTotal }}
            </td>
            <td
              role="cell"
              data-rotulo="FP"
              data-test="factor-potencia-total"
              class="px-2 py-2 whitespace-nowrap font-bold text-dm-text-0 font-mono tabular-nums"
            >
              <div class="flex flex-wrap items-center justify-center gap-x-1.5 gap-y-0.5">
                <span>{{ factorPotenciaTotal }}</span>
                <IndicadorRangoCosPhi
                  v-if="
                    props.instantanea?.factor_potencia_total !== null &&
                    props.instantanea?.factor_potencia_total !== undefined
                  "
                  :valor="props.instantanea.factor_potencia_total"
                  data-test="indicador-cosphi-total"
                />
                <SparklineTendencia
                  v-if="historialCosPhi.length > 0"
                  :valores="historialCosPhi"
                  etiqueta="Micro-tendencia de factor de potencia total"
                  data-test="sparkline-cosphi-total"
                />
                <span
                  v-if="phiTotalGrados !== null"
                  data-test="phi-total"
                  class="text-[11px] font-normal text-dm-text-muted font-mono tabular-nums"
                  :title="`Ángulo de desfasaje total (ϕ): ${phiTotalGrados > 0 ? '+' : ''}${phiTotalGrados}°${tipoReactivaTotal ? ' ' + tipoReactivaTotal : ''}`"
                >
                  ({{ phiTotalGrados > 0 ? '+' : '' }}{{ phiTotalGrados }}°{{
                    tipoReactivaTotal ? ' ' : ''
                  }}<span
                    v-if="tipoReactivaTotal"
                    data-test="tipo-reactiva-total"
                    class="ml-0.5 font-sans"
                    >{{ tipoReactivaTotal }}</span
                  >)
                </span>
              </div>
            </td>
          </tr>
        </tfoot>
      </table>
    </div>
  </div>
</template>

<style scoped>
/* La tabla necesita unos 700 px. Si su tarjeta es más angosta, cada fase pasa a dos renglones:
   arriba fase, potencia activa y FP; abajo tensión, corriente y reactiva. Depende del ancho de la
   tarjeta, no del de la pantalla: en tablet y notebook también es angosta. */
.marco-tabla {
  container-type: inline-size;
}

@container (width < 44rem) {
  table {
    display: block;
    min-width: 0;
  }

  thead {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
  }

  tbody,
  tfoot {
    display: block;
  }

  tbody tr,
  tfoot tr {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 0.5rem 0.25rem;
    padding-block: 0.5rem;
  }

  td {
    order: 1;
    padding: 0;
  }

  td[data-rotulo='Fase'],
  td[data-rotulo='Pot. Activa'],
  td[data-rotulo='FP'] {
    order: 0;
  }

  td::before {
    display: block;
    content: attr(data-rotulo);
    font-family: var(--font-sans, sans-serif);
    font-size: 0.6875rem;
    font-weight: 400;
    color: var(--text-color-dm-text-muted, var(--color-dm-text-muted));
  }
}
</style>
