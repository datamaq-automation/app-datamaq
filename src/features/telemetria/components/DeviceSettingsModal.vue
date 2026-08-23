<script setup lang="ts">
import { ref, watch, onMounted, onUnmounted } from 'vue'

import type { Dispositivo } from '@/core/types/dispositivo'
import BaseButton from '@/shared/ui/BaseButton.vue'

const props = defineProps<{
  abierto: boolean
  dispositivo: Dispositivo | null
  guardando?: boolean
}>()

const emit = defineEmits<{
  (e: 'cerrar'): void
  (
    e: 'guardar',
    cambios: {
      nombre: string
      ubicacion_tag: string | null
      numero_serie: string | null
      tipo_instalacion: string
      fases_con_ti: string
    },
  ): void
}>()

const nombre = ref('')
const ubicacionTag = ref('')
const numeroSerie = ref('')
const tipoInstalacion = ref('3P4W')
const fasesConTi = ref('R,S,T')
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
    tipo_instalacion: tipoInstalacion.value,
    fases_con_ti: fasesConTi.value,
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
            <span>IDENTIFICACIÓN Y UBICACIÓN (NORMA ISA-5.1)</span>
          </div>

          <div>
            <label
              for="input-nombre-medidor"
              class="block text-xs font-semibold text-dm-text-muted mb-1"
            >
              Nombre del Medidor / Proceso *
            </label>
            <input
              id="input-nombre-medidor"
              v-model="nombre"
              type="text"
              required
              data-test="input-nombre-medidor"
              class="w-full rounded-xl border border-dm-border-0 bg-dm-surface-0 px-3 py-2 text-sm text-dm-text-0 outline-none transition focus:border-dm-primary focus:ring-2 focus:ring-dm-primary/50"
              placeholder="ej. Inyectoras 1 a 4"
            />
          </div>

          <div>
            <label
              for="input-ubicacion-tag"
              class="block text-xs font-semibold text-dm-text-muted mb-1"
            >
              Ubicación / Tag de Tablero (Tag ISA)
            </label>
            <input
              id="input-ubicacion-tag"
              v-model="ubicacionTag"
              type="text"
              data-test="input-ubicacion-tag"
              class="w-full rounded-xl border border-dm-border-0 bg-dm-surface-0 px-3 py-2 text-sm text-dm-text-0 outline-none transition focus:border-dm-primary focus:ring-2 focus:ring-dm-primary/50"
              placeholder="ej. Nave 2 · Sala de Celdas BT · TGBT-02"
            />
          </div>

          <div>
            <label
              for="input-numero-serie"
              class="block text-xs font-semibold text-dm-text-muted mb-1"
            >
              Número de Serie de Placa
            </label>
            <input
              id="input-numero-serie"
              v-model="numeroSerie"
              type="text"
              data-test="input-numero-serie"
              class="w-full rounded-xl border border-dm-border-0 bg-dm-surface-0 px-3 py-2 text-sm text-dm-text-0 outline-none transition focus:border-dm-primary focus:ring-2 focus:ring-dm-primary/50"
              placeholder="ej. SN-2026-9821"
            />
          </div>
        </div>

        <!-- Bloque 2: Metrología y Configuración Eléctrica -->
        <div class="rounded-xl border border-dm-text-0/10 bg-dm-surface-1/40 p-4 space-y-3">
          <div class="flex items-center gap-2 text-cyan-400 font-bold text-xs">
            <span>⚡</span>
            <span>PARÁMETROS METROLÓGICOS DE CONEXIÓN</span>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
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
                <option value="R,S,T">R, S, T (3-TI Completo)</option>
                <option value="S,T">S, T (2-TI Método Aron)</option>
                <option value="R,T">R, T (2-TI Reducción)</option>
              </select>
            </div>
          </div>
        </div>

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
