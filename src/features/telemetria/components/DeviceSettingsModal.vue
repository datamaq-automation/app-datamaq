<script setup lang="ts">
import { computed, ref, watch, onMounted, onUnmounted } from 'vue'

import type { CambioCalibracion, Dispositivo } from '@/core/types/dispositivo'
import CalibracionTi from '@/features/telemetria/components/CalibracionTi.vue'
import { etiquetaUso, USOS_INSTALACION } from '@/features/telemetria/dominio/calibracionMedidor'
import BaseButton from '@/shared/ui/BaseButton.vue'
import BaseCampoTexto from '@/shared/ui/BaseCampoTexto.vue'
import BaseIcono from '@/shared/ui/BaseIcono.vue'

const props = defineProps<{
  abierto: boolean
  dispositivo: Dispositivo | null
  guardando?: boolean
  /** La calibración cambia lo que se mide: la edita solo DataMaq (#328). */
  puedeCalibrar?: boolean
  /** Por qué no se guardó. Lo cargado queda en el formulario. */
  errorGuardado?: string | null
  errorCalibracion?: string | null
  calibracionGuardada?: boolean
}>()

const emit = defineEmits<{
  cerrar: []
  /** Solo los campos que cambiaron. */
  guardar: [cambios: Partial<Dispositivo>]
  calibrar: [cambio: CambioCalibracion]
  editarCalibracion: []
}>()

const nombre = ref('')
const ubicacionTag = ref('')
const numeroSerie = ref('')
const tipoInstalacion = ref('')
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
const errorValidacion = ref<string | null>(null)

function valoresDe(disp: Dispositivo) {
  return {
    nombre: disp.nombre || '',
    ubicacion_tag: disp.ubicacion_tag || '',
    numero_serie: disp.numero_serie || '',
    // Sin tarifa, el campo queda vacío: un valor por defecto inventaría un dato.
    categoria_tarifaria: disp.categoria_tarifaria?.trim() ?? '',
    tipo_instalacion: disp.tipo_instalacion || '',
    fases_con_ti: disp.fases_con_ti || 'R,S,T',
  }
}

// Por id: al guardar la calibración el medidor cambia, y no se pierde lo que se estaba escribiendo acá.
watch(
  () => props.dispositivo?.id,
  () => {
    if (!props.dispositivo) return
    const valores = valoresDe(props.dispositivo)
    nombre.value = valores.nombre
    ubicacionTag.value = valores.ubicacion_tag
    numeroSerie.value = valores.numero_serie
    categoriaTarifaria.value = valores.categoria_tarifaria
    tipoInstalacion.value = valores.tipo_instalacion
    fasesConTi.value = valores.fases_con_ti
    errorValidacion.value = null
  },
  { immediate: true },
)

/** Un uso que no está en la lista se muestra tal cual y no se cambia al guardar. */
const usoFueraDeLista = computed(() => {
  const actual = props.dispositivo?.tipo_instalacion || ''
  return USOS_INSTALACION.some((uso) => uso.valor === actual) ? null : actual
})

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
  if (!props.dispositivo) return
  const antes = valoresDe(props.dispositivo)
  const ahora = {
    nombre: nombre.value.trim(),
    ubicacion_tag: ubicacionTag.value.trim(),
    numero_serie: numeroSerie.value.trim(),
    categoria_tarifaria: categoriaTarifaria.value.trim(),
    // Sin permiso no se mandan.
    ...(props.puedeCalibrar
      ? { tipo_instalacion: tipoInstalacion.value, fases_con_ti: fasesConTi.value }
      : {}),
  }
  if (!ahora.nombre) {
    errorValidacion.value = 'El nombre del medidor es obligatorio.'
    return
  }
  // El backend no la borra: la reemplaza por otra.
  if (antes.categoria_tarifaria && !ahora.categoria_tarifaria) {
    errorValidacion.value = 'La categoría tarifaria no se puede borrar desde acá.'
    return
  }
  // Solo lo que cambió: hay medidores con datos que el servidor no deja editar, y mandarlos iguales
  // hacía fallar todo el guardado.
  const cambios = Object.fromEntries(
    Object.entries(ahora).filter(([campo, valor]) => valor !== antes[campo as keyof typeof antes]),
  )
  if (Object.keys(cambios).length === 0) {
    errorValidacion.value = 'No hay cambios para guardar.'
    return
  }
  errorValidacion.value = null
  emit('guardar', cambios)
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
          <BaseIcono nombre="engranaje" class="text-xl" />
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
      <div class="flex flex-col gap-4 overflow-y-auto py-4">
        <form class="flex flex-col gap-4 text-xs sm:text-sm" @submit.prevent="alGuardar">
          <!-- Bloque 1: Datos Operativos y Tagging ISA -->
          <div class="rounded-xl border border-dm-text-0/10 bg-dm-surface-1/40 p-4 space-y-3">
            <div class="flex items-center gap-2 text-dm-primary font-bold text-xs">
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
              <span>PARÁMETROS METROLÓGICOS DE CONEXIÓN</span>
            </div>

            <div v-if="!puedeCalibrar" data-test="calibracion-solo-lectura" class="space-y-1">
              <dl class="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-dm-text-0">
                <dt class="text-dm-text-muted">Uso</dt>
                <dd>{{ etiquetaUso(dispositivo?.tipo_instalacion) }}</dd>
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
                    Uso
                  </label>
                  <select
                    id="select-tipo-instalacion"
                    v-model="tipoInstalacion"
                    data-test="select-tipo-instalacion"
                    class="w-full rounded-xl border border-dm-border-0 bg-dm-surface-0 px-3 py-2 text-sm text-dm-text-0 outline-none transition focus:border-dm-primary focus:ring-2 focus:ring-dm-primary/50"
                  >
                    <option v-if="usoFueraDeLista !== null" :value="usoFueraDeLista">
                      {{ etiquetaUso(usoFueraDeLista) }}
                    </option>
                    <option v-for="uso in USOS_INSTALACION" :key="uso.valor" :value="uso.valor">
                      {{ uso.etiqueta }}
                    </option>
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
            v-if="errorValidacion || errorGuardado"
            role="alert"
            data-test="error-guardar-configuracion"
            class="rounded-xl border border-dm-danger/30 bg-dm-danger/10 p-3 text-dm-danger"
          >
            {{ errorValidacion || errorGuardado }}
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

        <CalibracionTi
          v-if="puedeCalibrar && dispositivo"
          :dispositivo="dispositivo"
          :guardando="guardando"
          :error="errorCalibracion"
          :guardada="calibracionGuardada"
          @guardar="emit('calibrar', $event)"
          @editar="emit('editarCalibracion')"
        />
      </div>
    </div>
  </div>
</template>
