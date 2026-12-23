<script setup lang="ts">
import { onMounted, onUnmounted, ref, watch } from 'vue'
import type { Dispositivo } from '@/core/types/dispositivo'
import type { MaquinaCreate } from '@/core/types/maquina'
import BaseButton from '@/shared/ui/BaseButton.vue'
import BaseCampoTexto from '@/shared/ui/BaseCampoTexto.vue'

const props = defineProps<{
  abierto: boolean
  dispositivosDisponibles: Dispositivo[]
  guardando?: boolean
  /** Motivo por el que falló el último intento. Lo informa el padre. */
  errorServidor?: string | null
}>()

const emit = defineEmits<{
  cerrar: []
  crear: [payload: MaquinaCreate]
}>()

const nombre = ref('')
const dispositivoId = ref('')
const errorValidacion = ref<string | null>(null)

function resetForm(): void {
  nombre.value = ''
  dispositivoId.value = props.dispositivosDisponibles[0]?.id ?? ''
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
    errorValidacion.value = 'El nombre de la máquina es obligatorio.'
    return
  }
  if (!dispositivoId.value) {
    errorValidacion.value = 'Elegí el medidor (dispositivo) que va a alimentar esta máquina.'
    return
  }

  errorValidacion.value = null
  emit('crear', {
    nombre: nombre.value.trim(),
    dispositivo_id: dispositivoId.value,
  })
}
</script>

<template>
  <div
    v-if="abierto"
    class="fixed inset-0 z-50 flex items-center justify-center p-4"
    role="dialog"
    aria-modal="true"
    aria-labelledby="titulo-modal-maquina"
  >
    <div
      class="fixed inset-0 bg-black/60 backdrop-blur-sm transition-opacity"
      aria-hidden="true"
      @click="emit('cerrar')"
    />

    <div
      class="relative w-full max-w-md rounded-2xl border border-dm-border-0 bg-dm-surface-0 p-6 shadow-2xl space-y-4"
    >
      <div class="flex items-center justify-between border-b border-dm-border-0 pb-3">
        <h3 id="titulo-modal-maquina" class="text-base font-semibold text-dm-text-0">
          Nueva Máquina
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
          id="nombre-maquina"
          v-model="nombre"
          etiqueta="Nombre de la máquina"
          placeholder="Ej: Formadora de Bolsas 1"
          requerido
          data-test="input-nombre-maquina"
        />

        <div class="space-y-1">
          <label for="dispositivo-maquina" class="block font-semibold text-dm-text-muted">
            Medidor de energía asociado
          </label>
          <select
            id="dispositivo-maquina"
            v-model="dispositivoId"
            data-test="select-dispositivo-maquina"
            class="w-full rounded-xl border border-dm-border-0 bg-dm-surface-0 px-3 py-2 text-sm text-dm-text-0 outline-none focus:border-dm-primary focus:ring-2 focus:ring-dm-primary/50"
          >
            <option v-if="dispositivosDisponibles.length === 0" value="" disabled>
              No hay medidores disponibles para asociar
            </option>
            <option
              v-for="dispositivo in dispositivosDisponibles"
              :key="dispositivo.id"
              :value="dispositivo.id"
            >
              {{ dispositivo.nombre }} ({{ dispositivo.device_uid }})
            </option>
          </select>
          <p class="text-[11px] text-dm-text-muted">
            Después de crear la máquina vas a poder calibrar el umbral de marcha con el historial de
            potencia de este medidor.
          </p>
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
            :deshabilitado="guardando || dispositivosDisponibles.length === 0"
            class="py-2 text-xs"
          >
            {{ guardando ? 'Creando...' : 'Crear Máquina' }}
          </BaseButton>
        </div>
      </form>
    </div>
  </div>
</template>
