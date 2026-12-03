<script setup lang="ts">
import { ref } from 'vue'

import type { Carga, IntervaloActividad } from '@/core/types/cargas'
import BaseBadge from '@/shared/ui/BaseBadge.vue'
import BaseButton from '@/shared/ui/BaseButton.vue'
import { logWarn } from '@/shared/utils/logger'

const props = withDefaults(
  defineProps<{
    intervalos: IntervaloActividad[]
    cargas: Carga[]
    guardando: boolean
    puedeEscribir?: boolean
  }>(),
  {
    puedeEscribir: true,
  },
)

const emit = defineEmits<{
  confirmar: [intervaloId: number, cargaId: string, notas?: string]
  desatribuir: [intervaloId: number]
}>()

const cargasSeleccionadas = ref<Record<number, string>>({})

function extraerSugerencia(notas: string | null): { nombre: string; confianza: string } | null {
  if (!notas) return null
  // "Sugerido por regla: Heladera (88%)"
  const match = notas.match(/Sugerido por regla:\s*([^(]+)\s*(?:\((\d+[%]?)\))?/)
  if (!match || !match[1]) return null
  return {
    nombre: match[1].trim(),
    confianza: match[2] ? (match[2].endsWith('%') ? match[2] : `${match[2]}%`) : '80%',
  }
}

function buscarCargaSugerida(nombreSugerido: string): Carga | undefined {
  const norm = nombreSugerido.toLowerCase()
  return props.cargas.find(
    (c) => c.nombre.toLowerCase().includes(norm) || norm.includes(c.nombre.toLowerCase()),
  )
}

function manejarConfirmarRapido(intervalo: IntervaloActividad): void {
  const sugerencia = extraerSugerencia(intervalo.notas)
  if (!sugerencia) return

  const carga = buscarCargaSugerida(sugerencia.nombre)
  if (carga && intervalo.id !== undefined && intervalo.id !== null) {
    emit('confirmar', intervalo.id, carga.id, 'Confirmación rápida')
  }
}

function manejarAsignarManual(intervaloId: number | null | undefined): void {
  if (intervaloId === undefined || intervaloId === null) return
  const cargaId = cargasSeleccionadas.value[intervaloId]
  if (cargaId) {
    emit('confirmar', intervaloId, cargaId, 'Asignación manual')
  }
}

function formatearDuracion(segundos: number): string {
  if (segundos < 60) return `${Math.round(segundos)} s`
  const min = Math.round(segundos / 60)
  return `${min} min`
}

function formatearHora(iso: string): string {
  try {
    const d = new Date(iso)
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false })
  } catch (err) {
    logWarn('analisis_cargas:bandeja:error_formatear_hora', {
      error: err instanceof Error ? err.message : String(err),
    })
    return iso
  }
}
</script>

<template>
  <div class="bandeja-intervalos space-y-4">
    <div
      v-if="intervalos.length === 0"
      class="rounded-xl border border-dm-border-0/50 bg-dm-surface-0/30 p-8 text-center text-sm text-dm-text-muted"
    >
      No hay eventos pendientes de confirmación. ¡Todos los intervalos del período están atribuidos!
    </div>

    <div v-else class="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
      <div
        v-for="item in intervalos"
        :key="item.id ?? Math.random()"
        class="flex flex-col justify-between rounded-xl border border-dm-border-0 bg-dm-surface-0/70 p-4 shadow-sm transition-all hover:border-dm-accent/40"
      >
        <div class="space-y-3">
          <!-- Cabecera de Horario y Duración -->
          <div class="flex items-center justify-between text-xs text-dm-text-muted">
            <span class="font-mono font-medium text-dm-text-0">
              {{ formatearHora(item.inicio_at) }} – {{ formatearHora(item.fin_at) }}
            </span>
            <span class="rounded bg-dm-surface-1 px-1.5 py-0.5 font-mono">
              {{ formatearDuracion(item.duracion_segundos) }}
            </span>
          </div>

          <!-- Métricas eléctricas clave -->
          <div class="grid grid-cols-3 gap-2 rounded-lg bg-dm-surface-1/40 p-2 text-center text-xs">
            <div>
              <div class="text-dm-text-muted">Potencia</div>
              <div class="font-mono font-semibold text-dm-text-0">
                {{
                  item.potencia_media_W !== null ? `${Math.round(item.potencia_media_W)} W` : '-'
                }}
              </div>
            </div>
            <div>
              <div class="text-dm-text-muted">Reactiva</div>
              <div class="font-mono font-semibold text-dm-text-0">
                {{
                  item.delta_reactiva_VAR !== null
                    ? `${Math.round(item.delta_reactiva_VAR)} VAr`
                    : '-'
                }}
              </div>
            </div>
            <div>
              <div class="text-dm-text-muted">Energía</div>
              <div class="font-mono font-semibold text-dm-text-0">
                {{ item.energia_kwh !== null ? `${item.energia_kwh.toFixed(3)} kWh` : '-' }}
              </div>
            </div>
          </div>

          <!-- Sugerencia y Badge de Confianza -->
          <div v-if="item.notas" class="space-y-1.5">
            <div class="flex items-center gap-1.5 text-xs text-dm-text-muted">
              <span>{{ item.notas }}</span>
            </div>
            <div v-if="item.confianza" class="flex items-center gap-2">
              <BaseBadge
                :etiqueta="`${Math.round(item.confianza * 100)}% confianza`"
                :variante="item.confianza >= 0.8 ? 'exito' : 'info'"
              />
            </div>
          </div>
        </div>

        <!-- Acciones de confirmación humana -->
        <div class="mt-4 border-t border-dm-border-0/40 pt-3 space-y-2">
          <!-- Botón de Confirmación Rápida si existe carga sugerida -->
          <BaseButton
            v-if="
              extraerSugerencia(item.notas) &&
              buscarCargaSugerida(extraerSugerencia(item.notas)!.nombre)
            "
            data-test="btn-confirmar-sugerencia"
            variante="primario"
            :deshabilitado="guardando || !props.puedeEscribir"
            class="w-full py-2 text-xs"
            @click="manejarConfirmarRapido(item)"
          >
            Confirmar sugerencia
          </BaseButton>

          <!-- Asignación manual / Dropdown alternativo -->
          <div class="flex items-center gap-2">
            <select
              v-model="cargasSeleccionadas[item.id!]"
              class="w-full rounded-lg border border-dm-border-0 bg-dm-surface-0 px-2 py-1.5 text-xs text-dm-text-0 focus:outline-none focus:ring-1 focus:ring-dm-accent"
              aria-label="Seleccionar aparato para asignar"
            >
              <option value="" disabled selected>Asignar a aparato...</option>
              <option v-for="carga in cargas" :key="carga.id" :value="carga.id">
                {{ carga.nombre }} ({{
                  carga.potencia_nominal_w ?? carga.potencia_esperada_w ?? '?'
                }}
                W)
              </option>
            </select>
            <button
              type="button"
              :disabled="guardando || !props.puedeEscribir || !cargasSeleccionadas[item.id!]"
              class="shrink-0 rounded-lg bg-dm-surface-1 px-3 py-1.5 text-xs font-medium text-dm-text-0 hover:bg-dm-surface-2 disabled:opacity-40"
              @click="manejarAsignarManual(item.id)"
            >
              Asignar
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
