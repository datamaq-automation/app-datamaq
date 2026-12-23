<script setup lang="ts">
import { onMounted, onUnmounted, ref, watch } from 'vue'

import type { CargaCreate, CategoriaCarga, NaturalezaElectrica } from '@/core/types/cargas'
import BaseButton from '@/shared/ui/BaseButton.vue'
import BaseCampoTexto from '@/shared/ui/BaseCampoTexto.vue'

const props = defineProps<{
  abierto: boolean
  deviceId: string
  guardando?: boolean
  /** Motivo por el que falló el último intento. Lo informa el padre. */
  errorServidor?: string | null
}>()

const emit = defineEmits<{
  cerrar: []
  crear: [payload: CargaCreate]
}>()

const nombre = ref('')
const categoria = ref<CategoriaCarga>('OTROS')
const naturaleza = ref<NaturalezaElectrica>('MIXTA')
const potenciaW = ref('')
const errorValidacion = ref<string | null>(null)

function resetForm(): void {
  nombre.value = ''
  categoria.value = 'OTROS'
  naturaleza.value = 'MIXTA'
  potenciaW.value = ''
  errorValidacion.value = null
}

watch(
  () => props.abierto,
  (abierto) => {
    if (abierto) {
      resetForm()
      if (typeof document !== 'undefined') {
        document.body.style.overflow = 'hidden'
      }
    } else if (typeof document !== 'undefined') {
      document.body.style.overflow = ''
    }
  },
)

function manejarKeydown(e: KeyboardEvent): void {
  if (e.key === 'Escape' && props.abierto) {
    emit('cerrar')
  }
}

onMounted(() => {
  if (typeof window !== 'undefined') {
    window.addEventListener('keydown', manejarKeydown)
  }
})

onUnmounted(() => {
  if (typeof window !== 'undefined') {
    window.removeEventListener('keydown', manejarKeydown)
    document.body.style.overflow = ''
  }
})

function enviarFormulario(): void {
  if (!nombre.value.trim()) {
    errorValidacion.value = 'El nombre de la carga es obligatorio.'
    return
  }

  let pot: number | null = null
  const potVal = String(potenciaW.value ?? '').trim()
  if (potVal) {
    const num = Number(potVal)
    if (Number.isNaN(num) || num <= 0) {
      errorValidacion.value = 'La potencia nominal debe ser un número positivo.'
      return
    }
    pot = num
  }

  errorValidacion.value = null
  emit('crear', {
    dispositivo_id: props.deviceId,
    nombre: nombre.value.trim(),
    categoria: categoria.value,
    naturaleza_electrica: naturaleza.value,
    potencia_nominal_w: pot,
  })
}
</script>

<template>
  <div
    v-if="abierto"
    class="fixed inset-0 z-50 flex items-center justify-center p-4"
    role="dialog"
    aria-modal="true"
    aria-labelledby="titulo-modal-carga"
  >
    <!-- Backdrop -->
    <div
      class="fixed inset-0 bg-black/60 backdrop-blur-sm transition-opacity"
      aria-hidden="true"
      @click="emit('cerrar')"
    />

    <!-- Contenido Modal -->
    <div
      class="relative w-full max-w-md rounded-2xl border border-dm-border-0 bg-dm-surface-0 p-6 shadow-2xl space-y-4"
    >
      <div class="flex items-center justify-between border-b border-dm-border-0 pb-3">
        <h3 id="titulo-modal-carga" class="text-base font-semibold text-dm-text-0">
          Nueva Carga en Catálogo
        </h3>
        <button
          type="button"
          class="rounded-lg p-1 text-dm-text-muted hover:bg-dm-surface-1 hover:text-dm-text-0"
          aria-label="Cerrar modal"
          @click="emit('cerrar')"
        >
          ✕
        </button>
      </div>

      <form class="space-y-4 text-xs" @submit.prevent="enviarFormulario">
        <BaseCampoTexto
          id="nombre-carga"
          v-model="nombre"
          etiqueta="Nombre del electrodoméstico o máquina"
          placeholder="Ej: Aire Acondicionado Taller"
          requerido
          data-test="input-nombre-carga"
        />

        <div class="space-y-1">
          <label for="categoria-carga" class="block font-semibold text-dm-text-muted">
            Categoría
          </label>
          <select
            id="categoria-carga"
            v-model="categoria"
            class="w-full rounded-xl border border-dm-border-0 bg-dm-surface-0 px-3 py-2 text-sm text-dm-text-0 outline-none focus:border-dm-primary focus:ring-2 focus:ring-dm-primary/50"
          >
            <option value="REFRIGERACION">Refrigeración</option>
            <option value="COCCION">Cocción</option>
            <option value="CALENTAMIENTO_AGUA">Calentamiento de Agua</option>
            <option value="LAVADO">Lavado</option>
            <option value="ILUMINACION">Iluminación</option>
            <option value="CLIMATIZACION">Climatización</option>
            <option value="FUERZA_MOTRIZ">Fuerza Motriz / Motores</option>
            <option value="OTROS">Otros</option>
          </select>
        </div>

        <div class="space-y-1">
          <label for="naturaleza-carga" class="block font-semibold text-dm-text-muted">
            Naturaleza Eléctrica
          </label>
          <select
            id="naturaleza-carga"
            v-model="naturaleza"
            class="w-full rounded-xl border border-dm-border-0 bg-dm-surface-0 px-3 py-2 text-sm text-dm-text-0 outline-none focus:border-dm-primary focus:ring-2 focus:ring-dm-primary/50"
          >
            <option value="RESISTIVA">Resistiva (cos φ ≈ 1, Q ≈ 0)</option>
            <option value="MOTOR">Motor / Inductiva (cos φ 0.5 - 0.8, Q alta)</option>
            <option value="ELECTRONICA">Electrónica / Fuentes conmutadas</option>
            <option value="MIXTA">Mixta</option>
          </select>
        </div>

        <div class="space-y-1">
          <label for="potencia-carga" class="block font-semibold text-dm-text-muted">
            Potencia Nominal Estimada (Watts)
          </label>
          <input
            id="potencia-carga"
            v-model="potenciaW"
            type="number"
            step="1"
            min="1"
            placeholder="Ej: 2200"
            class="w-full rounded-xl border border-dm-border-0 bg-dm-surface-0 px-3 py-2 text-sm text-dm-text-0 outline-none focus:border-dm-primary focus:ring-2 focus:ring-dm-primary/50"
          />
        </div>

        <div v-if="errorValidacion" class="rounded-lg bg-dm-danger/10 p-2 text-xs text-dm-danger">
          {{ errorValidacion }}
        </div>

        <p
          v-if="errorServidor"
          role="alert"
          data-test="error-servidor"
          class="rounded-lg bg-dm-danger/10 p-2 text-xs text-dm-danger"
        >
          {{ errorServidor }}
        </p>

        <div class="flex items-center justify-end gap-2 pt-2">
          <BaseButton
            tipo="button"
            variante="secundario"
            class="py-2 text-xs"
            @click="emit('cerrar')"
          >
            Cancelar
          </BaseButton>
          <BaseButton
            tipo="submit"
            variante="primario"
            :deshabilitado="guardando"
            class="py-2 text-xs"
          >
            {{ guardando ? 'Guardando...' : 'Guardar Carga' }}
          </BaseButton>
        </div>
      </form>
    </div>
  </div>
</template>
