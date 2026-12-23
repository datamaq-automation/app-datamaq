<script setup lang="ts">
import { ref, watch, onMounted, onUnmounted } from 'vue'

import type { Dispositivo } from '@/core/types/dispositivo'
import BaseButton from '@/shared/ui/BaseButton.vue'
import BaseCampoTexto from '@/shared/ui/BaseCampoTexto.vue'

const props = defineProps<{
  abierto: boolean
  dispositivo: Dispositivo | null
  guardando?: boolean
  /** La calibración cambia lo que se mide: la edita solo DataMaq (#328). */
  puedeCalibrar?: boolean
  /** Por qué no se guardó. Lo cargado queda en el formulario. */
  errorGuardado?: string | null
}>()

const emit = defineEmits<{
  (e: 'cerrar'): void
  (
    e: 'guardar',
    cambios: {
      nombre: string
      ubicacion_tag: string | null
      numero_serie: string | null
      categoria_tarifaria?: string | null
      tipo_instalacion?: string
      fases_con_ti?: string
      invertido?: boolean
      orden_fases?: string[] | null
    },
  ): void
}>()

const nombre = ref('')
const ubicacionTag = ref('')
const numeroSerie = ref('')
const tipoInstalacion = ref('3P4W')
const fasesConTi = ref('R,S,T')
// Texto libre: la tarifa depende de la distribuidora y del nivel de tensión. Las sugerencias salen
// de los valores que ya usan los datos (T3-MT viene de la acometida de Planta Beta); no se inventan variantes.
const SUGERENCIAS_CATEGORIA_TARIFARIA: ReadonlyArray<{ valor: string; etiqueta: string }> = [
  { valor: 'T3', etiqueta: 'Grandes usuarios (media/baja tensión, medición reactiva total)' },
  { valor: 'T3-MT', etiqueta: 'Tarifa 3 en media tensión (13,2 kV)' },
  { valor: 'T2', etiqueta: 'Medianas demandas (medición de reactiva activa)' },
  { valor: 'T1-G', etiqueta: 'General / comercial monofásico o trifásico' },
  { valor: 'T1-R', etiqueta: 'Residencial monofásico (exento de recargo de reactiva)' },
]
const categoriaTarifaria = ref('')
const invertido = ref(false)
const ordenFases = ref<string | null>(null)
const errorValidacion = ref<string | null>(null)

watch(
  () => props.dispositivo,
  (disp) => {
    if (disp) {
      nombre.value = disp.nombre || ''
      ubicacionTag.value = disp.ubicacion_tag || ''
      numeroSerie.value = disp.numero_serie || ''
      tipoInstalacion.value = disp.tipo_instalacion || '3P4W'
      fasesConTi.value = disp.fases_con_ti || 'R,S,T'
      invertido.value = disp.invertido ?? false
      ordenFases.value = disp.orden_fases ? disp.orden_fases.join(',') : null
      // Sin tarifa, el campo queda vacío: un valor por defecto inventaría un dato. Vacío = no se escribe.
      categoriaTarifaria.value = disp.categoria_tarifaria?.trim() ?? ''
      errorValidacion.value = null
    }
  },
  { immediate: true },
)

function manejarKeydown(e: KeyboardEvent): void {
  if (e.key === 'Escape' && props.abierto) {
    emit('cerrar')
  }
}

watch(
  () => props.abierto,
  (estaAbierto) => {
    if (estaAbierto && typeof document !== 'undefined') {
      document.body.style.overflow = 'hidden'
    } else if (typeof document !== 'undefined') {
      document.body.style.overflow = ''
    }
  },
)

onMounted(() => {
  if (typeof window !== 'undefined') {
    window.addEventListener('keydown', manejarKeydown)
  }
})

onUnmounted(() => {
  if (typeof window !== 'undefined') {
    window.removeEventListener('keydown', manejarKeydown)
  }
  if (typeof document !== 'undefined') {
    document.body.style.overflow = ''
  }
})

function alGuardar(): void {
  if (!nombre.value.trim()) {
    errorValidacion.value = 'El nombre del medidor es obligatorio.'
    return
  }

  errorValidacion.value = null
  emit('guardar', {
    nombre: nombre.value.trim(),
    ubicacion_tag: ubicacionTag.value.trim() || null,
    numero_serie: numeroSerie.value.trim() || null,
    // Vacío = no tocar el campo en el backend (`None` no se escribe).
    categoria_tarifaria: categoriaTarifaria.value.trim() || null,
    // Sin permiso no se mandan: un campo ausente no se escribe en el backend.
    ...(props.puedeCalibrar
      ? {
          tipo_instalacion: tipoInstalacion.value,
          fases_con_ti: fasesConTi.value,
          invertido: invertido.value,
          orden_fases: ordenFases.value
            ? ordenFases.value
                .split(',')
                .map((s) => s.trim())
                .filter(Boolean)
            : null,
        }
      : {}),
  })
}
</script>

<template>
  <div
    v-if="abierto"
    role="dialog"
    aria-modal="true"
    aria-labelledby="modal-configuracion-titulo"
    tabindex="-1"
    data-test="modal-configuracion-dispositivo"
    class="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 overflow-y-auto"
    @keydown.esc="emit('cerrar')"
  >
    <!-- Backdrop con desenfoque -->
    <div
      data-test="modal-backdrop"
      class="fixed inset-0 bg-black/75 backdrop-blur-sm transition-opacity"
      @click="emit('cerrar')"
    ></div>

    <!-- Contenedor del Modal -->
    <div
      class="relative z-10 flex max-h-[90vh] w-full max-w-xl flex-col rounded-2xl border border-dm-text-0/15 bg-dm-surface-0 p-5 sm:p-6 shadow-2xl overflow-hidden"
    >
      <!-- Cabecera -->
      <div class="flex items-center justify-between border-b border-dm-text-0/10 pb-4">
        <div class="flex items-center gap-2.5">
          <span class="text-xl">⚙️</span>
          <div>
            <h2 id="modal-configuracion-titulo" class="text-lg font-bold text-dm-text-0 sm:text-xl">
              Configuración de Medidor
            </h2>
            <p class="text-xs text-dm-text-muted">
              Identificación en planta y parámetros de metrología electrotécnica
            </p>
          </div>
        </div>

        <button
          data-test="btn-cerrar-configuracion"
          type="button"
          aria-label="Cerrar modal"
          class="rounded-lg p-1.5 text-dm-text-muted transition hover:bg-dm-surface-1 hover:text-dm-text-0 cursor-pointer"
          @click="emit('cerrar')"
        >
          <svg class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="2"
              d="M6 18L18 6M6 6l12 12"
            />
          </svg>
        </button>
      </div>

      <!-- Formulario de Configuración -->
      <form
        class="flex flex-col gap-4 overflow-y-auto py-4 text-xs sm:text-sm"
        @submit.prevent="alGuardar"
      >
        <p
          v-if="errorValidacion"
          role="alert"
          class="rounded-xl border border-dm-danger/30 bg-dm-danger/10 p-3 text-xs text-dm-danger"
        >
          {{ errorValidacion }}
        </p>

        <!-- Bloque 1: Datos Operativos y Tagging ISA -->
        <div class="rounded-xl border border-dm-text-0/10 bg-dm-surface-1/40 p-4 space-y-3">
          <div class="flex items-center gap-2 text-dm-primary font-bold text-xs">
            <span>🏷️</span>
            <span>IDENTIFICACIÓN Y UBICACIÓN</span>
          </div>

          <BaseCampoTexto
            id="input-nombre-medidor"
            v-model="nombre"
            etiqueta="Nombre del Medidor / Proceso *"
            requerido
            data-test="input-nombre-medidor"
            placeholder="ej. Inyectoras 1 a 4"
          />

          <BaseCampoTexto
            id="input-ubicacion-tag"
            v-model="ubicacionTag"
            etiqueta="Ubicación o etiqueta del tablero"
            data-test="input-ubicacion-tag"
            placeholder="ej. Nave 2 · Sala de Celdas BT · TGBT-02"
          />

          <BaseCampoTexto
            id="input-numero-serie"
            v-model="numeroSerie"
            etiqueta="Número de Serie de Placa"
            data-test="input-numero-serie"
            placeholder="ej. SN-2026-9821"
          />
        </div>

        <!-- Bloque 2: Metrología y Configuración Eléctrica -->
        <div class="rounded-xl border border-dm-text-0/10 bg-dm-surface-1/40 p-4 space-y-3">
          <div class="flex items-center gap-2 text-cyan-400 font-bold text-xs">
            <span>⚡</span>
            <span>PARÁMETROS METROLÓGICOS DE CONEXIÓN</span>
          </div>

          <div v-if="!puedeCalibrar" data-test="calibracion-solo-lectura" class="space-y-1">
            <dl class="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-dm-text-0">
              <dt class="text-dm-text-muted">Instalación</dt>
              <dd>{{ dispositivo?.tipo_instalacion || 'Sin dato' }}</dd>
              <dt class="text-dm-text-muted">Fases con TI</dt>
              <dd>{{ dispositivo?.fases_con_ti || 'Sin dato' }}</dd>
            </dl>
            <p class="text-xs text-dm-text-muted">
              Lo configura DataMaq. Si no coincide con tu instalación, avisanos.
            </p>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <template v-if="puedeCalibrar">
              <div>
                <label
                  for="select-tipo-instalacion"
                  class="block text-xs font-semibold text-dm-text-muted mb-1"
                >
                  Topología de Red
                </label>
                <select
                  id="select-tipo-instalacion"
                  v-model="tipoInstalacion"
                  data-test="select-tipo-instalacion"
                  class="w-full rounded-xl border border-dm-border-0 bg-dm-surface-0 px-3 py-2 text-sm text-dm-text-0 outline-none transition focus:border-dm-primary focus:ring-2 focus:ring-dm-primary/50"
                >
                  <option value="3P4W">3P4W (Trifásico 4 Hilos + Neutro)</option>
                  <option value="3P3W">3P3W (Trifásico 3 Hilos / Delta)</option>
                  <option value="1P2W">1P2W (Monofásico 2 Hilos)</option>
                </select>
              </div>

              <div>
                <label
                  for="select-fases-con-ti"
                  class="block text-xs font-semibold text-dm-text-muted mb-1"
                >
                  Fases con TI Instalados
                </label>
                <select
                  id="select-fases-con-ti"
                  v-model="fasesConTi"
                  data-test="select-fases-con-ti"
                  class="w-full rounded-xl border border-dm-border-0 bg-dm-surface-0 px-3 py-2 text-sm text-dm-text-0 outline-none transition focus:border-dm-primary focus:ring-2 focus:ring-dm-primary/50"
                >
                  <option value="R,S,T">R, S, T (Trifásico Completo 3-TI)</option>
                  <option value="R">R (Monofásico - Fase R)</option>
                  <option value="S">S (Monofásico - Fase S)</option>
                  <option value="T">T (Monofásico - Fase T)</option>
                  <option value="S,T">S, T (2-TI Método Aron)</option>
                  <option value="R,T">R, T (2-TI Reducción)</option>
                </select>
              </div>

              <div>
                <label
                  for="checkbox-invertido"
                  class="block text-xs font-semibold text-dm-text-muted mb-1"
                >
                  Invertir TI (180°)
                </label>
                <div class="flex items-center gap-2">
                  <input id="checkbox-invertido" v-model="invertido" type="checkbox" />
                  <span class="text-sm text-dm-text-muted">Invertir signo de corriente (P/Q)</span>
                </div>
              </div>

              <div>
                <label
                  for="select-orden-fases"
                  class="block text-xs font-semibold text-dm-text-muted mb-1"
                >
                  Orden de fases (orden_fases)
                </label>
                <select
                  id="select-orden-fases"
                  v-model="ordenFases"
                  data-test="select-orden-fases"
                  class="w-full rounded-xl border border-dm-border-0 bg-dm-surface-0 px-3 py-2 text-sm text-dm-text-0 outline-none transition focus:border-dm-primary focus:ring-2 focus:ring-dm-primary/50"
                >
                  <option :value="null">Usar orden por defecto</option>
                  <option value="R,S,T">R,S,T</option>
                  <option value="R,T,S">R,T,S</option>
                  <option value="S,R,T">S,R,T</option>
                  <option value="S,T,R">S,T,R</option>
                  <option value="T,R,S">T,R,S</option>
                  <option value="T,S,R">T,S,R</option>
                  <option value="R,S">R,S</option>
                  <option value="R,T">R,T</option>
                  <option value="S,T">S,T</option>
                </select>
              </div>
            </template>

            <div class="sm:col-span-2">
              <label
                for="input-categoria-tarifaria"
                class="block text-xs font-semibold text-dm-text-muted mb-1"
              >
                Categoría Tarifaria Contractual (Res. ENRE)
              </label>
              <input
                id="input-categoria-tarifaria"
                v-model="categoriaTarifaria"
                type="text"
                list="sugerencias-categoria-tarifaria"
                autocomplete="off"
                data-test="input-categoria-tarifaria"
                class="w-full rounded-xl border border-dm-border-0 bg-dm-surface-0 px-3 py-2 text-sm text-dm-text-0 outline-none transition focus:border-dm-primary focus:ring-2 focus:ring-dm-primary/50"
              />
              <datalist id="sugerencias-categoria-tarifaria">
                <option
                  v-for="sugerencia in SUGERENCIAS_CATEGORIA_TARIFARIA"
                  :key="sugerencia.valor"
                  :value="sugerencia.valor"
                  :label="sugerencia.etiqueta"
                />
              </datalist>
              <p class="mt-1 text-xs text-dm-text-muted">
                Texto libre: si tu distribuidora usa otra nomenclatura, escribila tal cual.
              </p>
            </div>
          </div>
        </div>

        <p
          v-if="errorGuardado"
          role="alert"
          data-test="error-guardar-configuracion"
          class="rounded-xl border border-dm-danger/30 bg-dm-danger/10 p-3 text-dm-danger"
        >
          {{ errorGuardado }}
        </p>

        <!-- Botones de Acción -->
        <div class="flex items-center justify-end gap-3 pt-3 border-t border-dm-text-0/10">
          <button
            type="button"
            data-test="btn-cancelar-configuracion"
            class="rounded-xl border border-dm-text-0/15 bg-dm-surface-1 px-4 py-2 text-xs font-semibold text-dm-text-0 transition hover:bg-dm-surface-2 cursor-pointer"
            @click="emit('cerrar')"
          >
            Cancelar
          </button>
          <BaseButton
            tipo="submit"
            variante="primario"
            data-test="btn-guardar-configuracion"
            :deshabilitado="guardando"
          >
            {{ guardando ? 'Guardando...' : 'Guardar Cambios' }}
          </BaseButton>
        </div>
      </form>
    </div>
  </div>
</template>
