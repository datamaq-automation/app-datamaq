<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import type { MaquinaInferida } from '@/core/types/maquina'
import BadgeMaquinaInferida from '@/features/maquinas/components/BadgeMaquinaInferida.vue'
import BaseButton from '@/shared/ui/BaseButton.vue'
import BaseCampoTexto from '@/shared/ui/BaseCampoTexto.vue'

const props = defineProps<{
  abierto: boolean
  maquina: MaquinaInferida | null
  guardando?: boolean
}>()

const emit = defineEmits<{
  cerrar: []
  confirmar: [payload: { id: string; nombre: string; umbral_marcha_w?: number }]
}>()

const nombre = ref('')
const umbralMarchaW = ref<string | number>('')
const errorValidacion = ref<string | null>(null)

function resetForm(): void {
  if (props.maquina) {
    nombre.value = props.maquina.nombre
    // Sugerimos un umbral de marcha al 75% de la potencia detectada
    umbralMarchaW.value = Math.max(0, Math.round(props.maquina.potencia_w * 0.75))
  } else {
    nombre.value = ''
    umbralMarchaW.value = ''
  }
  errorValidacion.value = null
}

watch(
  () => props.maquina,
  () => {
    resetForm()
  },
  { immediate: true },
)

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

const potenciaKwFormateada = computed(() => {
  if (!props.maquina) return '0.0'
  return (props.maquina.potencia_w / 1000).toFixed(1)
})

const dispersionKwFormateada = computed(() => {
  if (!props.maquina) return '0.0'
  return (props.maquina.dispersion_w / 1000).toFixed(1)
})

function enviarConfirmacion(): void {
  if (!props.maquina) return

  const nombreLimpio = nombre.value.trim()
  if (!nombreLimpio) {
    errorValidacion.value = 'El nombre de la máquina no puede estar vacío.'
    return
  }

  const umbralNum = umbralMarchaW.value === '' ? undefined : Number(umbralMarchaW.value)

  if (umbralNum !== undefined && (isNaN(umbralNum) || umbralNum < 0)) {
    errorValidacion.value = 'El umbral de marcha debe ser un número mayor o igual a cero.'
    return
  }

  errorValidacion.value = null
  emit('confirmar', {
    id: props.maquina.id,
    nombre: nombreLimpio,
    umbral_marcha_w: umbralNum,
  })
}
</script>

<template>
  <div
    v-if="abierto && maquina"
    class="fixed inset-0 z-50 flex items-center justify-center p-4"
    role="dialog"
    aria-modal="true"
    aria-labelledby="titulo-modal-confirmar-inferida"
    data-test="modal-confirmar-maquina-inferida"
  >
    <div
      class="fixed inset-0 bg-black/60 backdrop-blur-sm transition-opacity"
      aria-hidden="true"
      @click="emit('cerrar')"
    />

    <div
      class="relative w-full max-w-lg rounded-2xl border border-dm-border-0 bg-dm-surface-0 p-6 shadow-2xl space-y-5"
    >
      <!-- Cabecera -->
      <div class="flex items-start justify-between border-b border-dm-border-0 pb-3">
        <div>
          <h3 id="titulo-modal-confirmar-inferida" class="text-base font-semibold text-dm-text-0">
            Confirmar Máquina Inferida (NILM)
          </h3>
          <p class="text-xs text-dm-text-muted mt-0.5">
            Homologación de firma detectada en transformador de planta
          </p>
        </div>
        <button
          type="button"
          class="rounded-lg p-1 text-dm-text-muted hover:bg-dm-surface-1 hover:text-dm-text-0"
          aria-label="Cerrar modal"
          @click="emit('cerrar')"
        >
          ✕
        </button>
      </div>

      <!-- Resumen de telemetría NILM -->
      <div class="rounded-xl border border-dm-border-1 bg-dm-surface-1/60 p-4 space-y-3">
        <div class="flex items-center justify-between">
          <span class="text-xs font-semibold text-dm-text-muted">Nivel de Confianza</span>
          <BadgeMaquinaInferida
            :confianza="maquina.confianza"
            texto="Firma NILM"
            data-test="modal-badge-confianza"
          />
        </div>

        <div class="grid grid-cols-3 gap-2 pt-2 border-t border-dm-border-1 text-center">
          <div class="p-2 rounded-lg bg-dm-surface-0/50">
            <dt class="text-[11px] text-dm-text-muted">Potencia Típica</dt>
            <dd class="text-sm font-bold text-dm-text-0" data-test="info-potencia">
              {{ potenciaKwFormateada }} kW
            </dd>
          </div>
          <div class="p-2 rounded-lg bg-dm-surface-0/50">
            <dt class="text-[11px] text-dm-text-muted">Dispersión</dt>
            <dd class="text-sm font-bold text-dm-text-0" data-test="info-dispersion">
              ±{{ dispersionKwFormateada }} kW
            </dd>
          </div>
          <div class="p-2 rounded-lg bg-dm-surface-0/50">
            <dt class="text-[11px] text-dm-text-muted">Ciclos Observados</dt>
            <dd class="text-sm font-bold text-dm-text-0" data-test="info-muestras">
              {{ maquina.muestras }}
            </dd>
          </div>
        </div>
      </div>

      <!-- Formulario de Homologación -->
      <form class="space-y-4 text-xs" @submit.prevent="enviarConfirmacion">
        <BaseCampoTexto
          id="nombre-maquina-inferida"
          v-model="nombre"
          etiqueta="Nombre asignado a la máquina"
          placeholder="Ej: Pulper N° 1"
          requerido
          data-test="input-nombre-maquina-inferida"
        />

        <div>
          <label
            for="umbral-marcha-inferida"
            class="block text-xs font-semibold text-dm-text-muted mb-1"
          >
            Umbral de marcha (W)
          </label>
          <input
            id="umbral-marcha-inferida"
            v-model="umbralMarchaW"
            type="number"
            min="0"
            step="100"
            data-test="input-umbral-marcha-inferida"
            class="w-full rounded-xl border border-dm-border-1 bg-dm-surface-1 px-4 py-3 text-sm text-dm-text-0 outline-none transition focus:border-dm-primary focus:ring-2 focus:ring-dm-primary/50"
            placeholder="Ej: 75000"
          />
          <p class="text-[11px] text-dm-text-muted mt-1">
            Calculado automáticamente al ~75% de la potencia nominal inferida para discriminar
            marcha en vacío vs. parada.
          </p>
        </div>

        <p
          v-if="errorValidacion"
          class="text-xs text-dm-error font-medium"
          role="alert"
          data-test="error-validacion"
        >
          {{ errorValidacion }}
        </p>

        <div class="flex items-center justify-end gap-3 pt-3 border-t border-dm-border-0">
          <BaseButton
            tipo="button"
            variante="secundario"
            data-test="btn-cancelar-confirmacion"
            @click="emit('cerrar')"
          >
            Cancelar
          </BaseButton>
          <BaseButton
            tipo="submit"
            variante="primario"
            data-test="btn-confirmar-alta-maquina"
            :cargando="guardando"
          >
            Confirmar y Dar de Alta
          </BaseButton>
        </div>
      </form>
    </div>
  </div>
</template>
