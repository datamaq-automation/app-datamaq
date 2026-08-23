<script setup lang="ts">
import { computed, ref } from 'vue'

import type { Alerta, FaseAlerta } from '@/core/types/alerta'

const props = defineProps<{
  alertas: Alerta[]
}>()

const emit = defineEmits<{ (e: 'resolver', id: number): void }>()

const filtroEstado = ref<'activas' | 'resueltas' | 'todas'>('activas')

const alertasCriticasAbiertas = computed(() => {
  return props.alertas.filter((a) => !a.esta_resuelta && esCritica(a.severidad))
})

const alertasAdvertenciasAbiertas = computed(() => {
  return props.alertas.filter((a) => !a.esta_resuelta && esAdvertencia(a.severidad))
})

const totalAbiertas = computed(() => {
  return props.alertas.filter((a) => !a.esta_resuelta).length
})

const totalResueltas = computed(() => {
  return props.alertas.filter((a) => a.esta_resuelta).length
})

const alertasFiltradas = computed(() => {
  if (filtroEstado.value === 'activas') {
    return props.alertas.filter((a) => !a.esta_resuelta)
  }
  if (filtroEstado.value === 'resueltas') {
    return props.alertas.filter((a) => a.esta_resuelta)
  }
  return props.alertas
})

function resolver(id: number): void {
  emit('resolver', id)
}

function esCritica(severidad: string): boolean {
  const s = severidad.toLowerCase()
  return s === 'critical' || s === 'critica' || s === 'alta'
}

function esAdvertencia(severidad: string): boolean {
  const s = severidad.toLowerCase()
  return s === 'warning' || s === 'advertencia' || s === 'media'
}

function obtenerFase(alerta: Alerta): FaseAlerta | null {
  if (alerta.fase) return alerta.fase
  const tipo = alerta.tipo_alerta.toLowerCase()
  const msg = alerta.mensaje.toLowerCase()
  if (tipo.includes('_r') || msg.includes('fase r')) return 'R'
  if (tipo.includes('_s') || msg.includes('fase s')) return 'S'
  if (tipo.includes('_t') || msg.includes('fase t')) return 'T'
  if (tipo.includes('_n') || msg.includes('neutro')) return 'N'
  if (
    tipo.includes('desbalance') ||
    tipo.includes('factor_potencia') ||
    tipo.includes('trifas') ||
    tipo.includes('total')
  )
    return '3F'
  return null
}

function formatearTipoAlerta(tipo: string): string {
  return tipo.replace(/_/g, ' ').toUpperCase()
}

function formatearHoraAlerta(iso: string): string {
  try {
    const d = new Date(iso)
    if (Number.isNaN(d.getTime())) return iso
    return d.toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' })
  } catch {
    return iso
  }
}

function formatearDuracion(segundos: number | null | undefined): string | null {
  if (segundos === null || segundos === undefined || segundos <= 0) return null
  const s = Math.round(segundos)
  if (s < 60) return `${s}s`
  const min = Math.floor(s / 60)
  const segRestantes = s % 60
  if (min < 60) {
    return segRestantes > 0 ? `${min}m ${segRestantes}s` : `${min}m`
  }
  const horas = Math.floor(min / 60)
  const minRestantes = min % 60
  return minRestantes > 0 ? `${horas}h ${minRestantes}m` : `${horas}h`
}
</script>

<template>
  <section
    class="flex flex-col gap-3 rounded-2xl border border-dm-text-0/10 bg-dm-surface-0/80 p-4 sm:p-5 shadow-lg backdrop-blur"
  >
    <!-- Cabecera del Panel con Título y Badges de Estado -->
    <div
      class="flex flex-wrap items-center justify-between gap-2 border-b border-dm-text-0/10 pb-3"
    >
      <div class="flex items-center gap-2.5">
        <h2 class="text-base font-bold text-dm-text-0 sm:text-lg">Alertas de Red</h2>

        <!-- Badges de Estado Electrotécnico -->
        <div class="flex items-center gap-1.5 text-xs">
          <span
            v-if="alertasCriticasAbiertas.length > 0"
            data-test="contador-criticas"
            class="rounded-full bg-dm-danger/20 px-2 py-0.5 text-[11px] font-bold text-dm-danger animate-pulse"
          >
            {{ alertasCriticasAbiertas.length }}
            {{ alertasCriticasAbiertas.length === 1 ? 'Crítica' : 'Críticas' }}
          </span>

          <span
            v-if="alertasAdvertenciasAbiertas.length > 0"
            data-test="contador-advertencias"
            class="rounded-full bg-dm-warning/20 px-2 py-0.5 text-[11px] font-bold text-dm-warning"
          >
            {{ alertasAdvertenciasAbiertas.length }}
            {{ alertasAdvertenciasAbiertas.length === 1 ? 'Advertencia' : 'Advertencias' }}
          </span>

          <span
            v-if="totalAbiertas === 0"
            data-test="contador-normal"
            class="inline-flex items-center gap-1 rounded-full bg-dm-success/15 px-2 py-0.5 text-[11px] font-semibold text-dm-success"
          >
            <span class="h-1.5 w-1.5 rounded-full bg-dm-success"></span>
            Sistema Normal
          </span>
        </div>
      </div>

      <!-- Selector de Pestañas / Filtro de Estado -->
      <div
        class="inline-flex items-center rounded-lg border border-dm-text-0/10 bg-dm-surface-1/60 p-0.5 text-xs"
      >
        <button
          data-test="tab-activas"
          type="button"
          class="rounded-md px-2.5 py-1 font-medium transition-all duration-150 ease-out active:scale-95 cursor-pointer touch-manipulation"
          :class="
            filtroEstado === 'activas'
              ? 'bg-dm-primary/20 text-dm-primary font-bold shadow-sm'
              : 'text-dm-text-muted hover:text-dm-text-0'
          "
          @click="filtroEstado = 'activas'"
        >
          Activas ({{ totalAbiertas }})
        </button>
        <button
          data-test="tab-resueltas"
          type="button"
          class="rounded-md px-2.5 py-1 font-medium transition-all duration-150 ease-out active:scale-95 cursor-pointer touch-manipulation"
          :class="
            filtroEstado === 'resueltas'
              ? 'bg-dm-primary/20 text-dm-primary font-bold shadow-sm'
              : 'text-dm-text-muted hover:text-dm-text-0'
          "
          @click="filtroEstado = 'resueltas'"
        >
          Resueltas ({{ totalResueltas }})
        </button>
        <button
          data-test="tab-todas"
          type="button"
          class="rounded-md px-2.5 py-1 font-medium transition-all duration-150 ease-out active:scale-95 cursor-pointer touch-manipulation"
          :class="
            filtroEstado === 'todas'
              ? 'bg-dm-primary/20 text-dm-primary font-bold shadow-sm'
              : 'text-dm-text-muted hover:text-dm-text-0'
          "
          @click="filtroEstado = 'todas'"
        >
          Todas ({{ alertas.length }})
        </button>
      </div>
    </div>

    <!-- Lista de Alertas -->
    <div v-if="alertasFiltradas.length === 0" class="py-6 text-center text-sm text-dm-text-muted">
      {{
        filtroEstado === 'activas'
          ? 'Sin alertas activas'
          : filtroEstado === 'resueltas'
            ? 'Sin alertas resueltas en el historial'
            : 'Sin alertas registradas'
      }}
    </div>

    <ul v-else class="flex flex-col gap-2.5 max-h-96 overflow-y-auto pr-1">
      <li
        v-for="alerta in alertasFiltradas"
        :key="alerta.id"
        class="flex flex-col justify-between gap-2.5 rounded-xl border p-3 transition sm:flex-row sm:items-center"
        :class="{
          'border-dm-danger/40 bg-dm-danger/10 shadow-sm':
            esCritica(alerta.severidad) && !alerta.esta_resuelta,
          'border-dm-warning/40 bg-dm-warning/10 shadow-sm':
            esAdvertencia(alerta.severidad) && !alerta.esta_resuelta,
          'border-dm-text-0/10 bg-dm-surface-1/40 opacity-75': alerta.esta_resuelta,
        }"
      >
        <!-- Lado Izquierdo: Badges + Mensaje + Telemetría -->
        <div class="flex flex-col gap-1.5 sm:max-w-[75%]">
          <div class="flex flex-wrap items-center gap-1.5">
            <!-- Badge de Severidad -->
            <span
              class="rounded-full px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider"
              :class="{
                'bg-dm-danger/20 text-dm-danger border border-dm-danger/30': esCritica(
                  alerta.severidad,
                ),
                'bg-dm-warning/20 text-dm-warning border border-dm-warning/30': esAdvertencia(
                  alerta.severidad,
                ),
                'bg-dm-text-muted/20 text-dm-text-muted':
                  !esCritica(alerta.severidad) && !esAdvertencia(alerta.severidad),
              }"
            >
              {{ formatearTipoAlerta(alerta.tipo_alerta) }}
            </span>

            <!-- Badge Cromático de Conductor / Fase -->
            <span
              v-if="obtenerFase(alerta) === 'R'"
              data-test="badge-fase-R"
              class="inline-flex h-4.5 w-4.5 items-center justify-center rounded-full border bg-dm-fase-r/20 text-[10px] font-bold text-[#d97706] border-dm-fase-r/40"
              title="Conductor Fase R (Marrón)"
            >
              R
            </span>
            <span
              v-else-if="obtenerFase(alerta) === 'S'"
              data-test="badge-fase-S"
              class="inline-flex h-4.5 w-4.5 items-center justify-center rounded-full border bg-neutral-800 text-[10px] font-bold text-neutral-200 border-neutral-600"
              title="Conductor Fase S (Negro)"
            >
              S
            </span>
            <span
              v-else-if="obtenerFase(alerta) === 'T'"
              data-test="badge-fase-T"
              class="inline-flex h-4.5 w-4.5 items-center justify-center rounded-full border bg-red-500/20 text-[10px] font-bold text-red-400 border-red-500/40"
              title="Conductor Fase T (Rojo)"
            >
              T
            </span>
            <span
              v-else-if="obtenerFase(alerta) === 'N'"
              data-test="badge-fase-N"
              class="inline-flex h-4.5 w-4.5 items-center justify-center rounded-full border bg-sky-500/20 text-[10px] font-bold text-sky-400 border-sky-500/40"
              title="Conductor Neutro (Celeste)"
            >
              N
            </span>
            <span
              v-else-if="obtenerFase(alerta) === '3F' || obtenerFase(alerta) === 'TOTAL'"
              data-test="badge-fase-3F"
              class="inline-flex h-4.5 px-1.5 items-center justify-center rounded border bg-dm-primary/15 text-[10px] font-extrabold text-dm-primary border-dm-primary/40"
              title="Magnitud Consolidada Trifásica (3Φ)"
            >
              3Φ
            </span>

            <!-- Timestamp de Disparo -->
            <span class="text-[11px] text-dm-text-muted">
              {{ formatearHoraAlerta(alerta.disparada_en) }}
            </span>
          </div>

          <!-- Mensaje descriptivo -->
          <p class="text-xs sm:text-sm font-medium text-dm-text-0">
            {{ alerta.mensaje }}
          </p>

          <!-- Telemetría física y metadatos de ingeniería -->
          <div
            v-if="alerta.valor_medido !== null && alerta.valor_medido !== undefined"
            class="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-dm-text-muted"
          >
            <span>
              Medido:
              <strong class="text-dm-text-0">
                {{ alerta.valor_medido }} {{ alerta.unidad ?? '' }}
              </strong>
            </span>
            <span v-if="alerta.valor_umbral !== null && alerta.valor_umbral !== undefined">
              Umbral:
              <strong class="text-dm-text-0">
                {{ alerta.valor_umbral }} {{ alerta.unidad ?? '' }}
              </strong>
            </span>
          </div>

          <!-- Metadatos de Resolución (duración y observaciones) -->
          <div
            v-if="alerta.esta_resuelta && (alerta.duracion_segundos || alerta.observaciones)"
            class="mt-1 flex flex-col gap-0.5 rounded-md bg-dm-surface-0/60 p-2 text-[11px] text-dm-text-muted border border-dm-text-0/5"
          >
            <span v-if="alerta.duracion_segundos">
              ⏱️ <strong>Duración:</strong> {{ formatearDuracion(alerta.duracion_segundos) }}
            </span>
            <span v-if="alerta.observaciones">
              📝 <strong>Notas:</strong> {{ alerta.observaciones }}
            </span>
          </div>
        </div>

        <!-- Lado Derecho: Estado / Botón Resolver -->
        <div class="flex items-center justify-end gap-2 shrink-0">
          <span
            v-if="alerta.esta_resuelta"
            data-test="badge-resuelta"
            class="inline-flex items-center gap-1 rounded-md bg-dm-success/15 px-2 py-1 text-xs font-semibold text-dm-success"
          >
            <svg
              class="h-3.5 w-3.5"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              stroke-width="2.5"
            >
              <path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7" />
            </svg>
            Resuelta
          </span>

          <button
            v-else
            :data-test="`boton-resolver-${alerta.id}`"
            type="button"
            class="rounded-lg bg-dm-danger/15 border border-dm-danger/30 px-3 py-1.5 text-xs font-bold text-dm-danger transition-all duration-150 ease-out hover:bg-dm-danger/25 hover:border-dm-danger/50 active:scale-95 cursor-pointer shadow-sm touch-manipulation"
            @click="resolver(alerta.id)"
          >
            Resolver
          </button>
        </div>
      </li>
    </ul>
  </section>
</template>
