<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import type { Carga, ConfirmarFirmaRequest } from '@/core/types/cargas'
import BaseButton from '@/shared/ui/BaseButton.vue'
import BaseCampoTexto from '@/shared/ui/BaseCampoTexto.vue'

const props = withDefaults(
  defineProps<{
    abierto: boolean
    /** Carga con firma INFERIDA. El `id` es el de la carga que se confirma (#208). */
    maquina: Carga | null
    guardando?: boolean
    /** Mensaje del último intento de confirmar (403, 404, 409, 422). Lo muestra el padre. */
    errorServidor?: string | null
    /** Solo operador o superadmin confirman firmas (el backend responde 403 al resto). */
    puedeEscribir?: boolean
  }>(),
  { guardando: false, errorServidor: null, puedeEscribir: false },
)

const emit = defineEmits<{
  cerrar: []
  confirmar: [
    payload: {
      id: string
      nombre: string
      umbral_marcha_w?: number
      ajuste?: ConfirmarFirmaRequest
    },
  ]
}>()

const nombre = ref('')
const umbralMarchaW = ref<string | number>('')
const potenciaNominalKw = ref<string | number>('')
const toleranciaKw = ref<string | number>('')
const errorValidacion = ref<string | null>(null)

const firma = computed(() => props.maquina?.firma ?? null)

function resetForm(): void {
  if (props.maquina) {
    nombre.value = props.maquina.nombre
    // Sugerimos un umbral de marcha al 75% de la potencia detectada
    const potenciaW = props.maquina.firma?.potencia_w ?? 0
    umbralMarchaW.value = Math.max(0, Math.round(potenciaW * 0.75))
  } else {
    nombre.value = ''
    umbralMarchaW.value = ''
  }
  // Vacío = confirmar la firma tal como la infirió el motor (sin ajuste).
  potenciaNominalKw.value = ''
  toleranciaKw.value = ''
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

function enKw(valorW: number | undefined | null): string {
  if (valorW === undefined || valorW === null) return '—'
  return (valorW / 1000).toFixed(1)
}

const potenciaKwFormateada = computed(() => enKw(firma.value?.potencia_w))
const dispersionKwFormateada = computed(() => enKw(firma.value?.dispersion_w))
const muestrasFormateadas = computed(() => String(firma.value?.muestras ?? '—'))

/** Lee un campo numérico opcional: '' significa «sin ajuste». NaN se devuelve como NaN. */
function leerOpcional(valor: string | number): number | undefined {
  if (valor === '') return undefined
  return Number(valor)
}

function enviarConfirmacion(): void {
  if (!props.maquina || !props.puedeEscribir) return

  const nombreLimpio = nombre.value.trim()
  if (!nombreLimpio) {
    errorValidacion.value = 'El nombre de la máquina no puede estar vacío.'
    return
  }

  const umbralNum = leerOpcional(umbralMarchaW.value)
  if (umbralNum !== undefined && (isNaN(umbralNum) || umbralNum < 0)) {
    errorValidacion.value = 'El umbral de marcha debe ser un número mayor o igual a cero.'
    return
  }

  const potenciaAjuste = leerOpcional(potenciaNominalKw.value)
  if (potenciaAjuste !== undefined && (isNaN(potenciaAjuste) || potenciaAjuste <= 0)) {
    errorValidacion.value = 'La potencia nominal tiene que ser un número mayor que cero (kW).'
    return
  }

  const toleranciaAjuste = leerOpcional(toleranciaKw.value)
  if (toleranciaAjuste !== undefined && (isNaN(toleranciaAjuste) || toleranciaAjuste <= 0)) {
    errorValidacion.value = 'La tolerancia tiene que ser un número mayor que cero (kW).'
    return
  }

  // Espejo de la regla del backend: la dispersión no puede superar a la potencia, con el ajuste
  // aplicado. Si no, el servidor respondería 422 y se pierde el viaje.
  const potenciaEfectivaKw = potenciaAjuste ?? (firma.value?.potencia_w ?? 0) / 1000
  const toleranciaEfectivaKw = toleranciaAjuste ?? (firma.value?.dispersion_w ?? 0) / 1000
  if (toleranciaEfectivaKw > potenciaEfectivaKw) {
    errorValidacion.value = 'La tolerancia no puede superar la potencia nominal.'
    return
  }

  errorValidacion.value = null

  const ajuste: ConfirmarFirmaRequest | undefined =
    potenciaAjuste === undefined && toleranciaAjuste === undefined
      ? undefined
      : {
          ...(potenciaAjuste !== undefined && { potencia_nominal_kw: potenciaAjuste }),
          ...(toleranciaAjuste !== undefined && { tolerancia_kw: toleranciaAjuste }),
        }

  emit('confirmar', {
    id: props.maquina.id,
    nombre: nombreLimpio,
    umbral_marcha_w: umbralNum,
    ajuste,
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
      class="relative max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-dm-border-0 bg-dm-surface-0 p-6 shadow-2xl space-y-5"
    >
      <!-- Cabecera -->
      <div class="flex items-start justify-between border-b border-dm-border-0 pb-3">
        <div>
          <h3 id="titulo-modal-confirmar-inferida" class="text-base font-semibold text-dm-text-0">
            Confirmar máquina inferida (NILM)
          </h3>
          <p class="text-xs text-dm-text-muted mt-0.5">
            Homologación de la firma detectada por telemetría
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

      <!-- Métricas de la firma inferida: solo lo que entrega la carga -->
      <div class="rounded-xl border border-dm-border-1 bg-dm-surface-1/60 p-4">
        <dl class="grid grid-cols-3 gap-2 text-center">
          <div class="p-2 rounded-lg bg-dm-surface-0/50">
            <dt class="text-[11px] text-dm-text-muted">Potencia detectada</dt>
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
            <dt class="text-[11px] text-dm-text-muted">Muestras</dt>
            <dd class="text-sm font-bold text-dm-text-0" data-test="info-muestras">
              {{ muestrasFormateadas }}
            </dd>
          </div>
        </dl>
      </div>

      <!-- Formulario de homologación -->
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
            for="potencia-nominal-inferida"
            class="block text-xs font-semibold text-dm-text-muted mb-1"
          >
            Potencia nominal (kW), opcional
          </label>
          <input
            id="potencia-nominal-inferida"
            v-model="potenciaNominalKw"
            type="number"
            min="0"
            step="0.1"
            aria-describedby="ayuda-potencia-nominal"
            data-test="input-potencia-nominal-inferida"
            class="w-full rounded-xl border border-dm-border-1 bg-dm-surface-1 px-4 py-3 text-sm text-dm-text-0 outline-none transition focus:border-dm-primary focus:ring-2 focus:ring-dm-primary/50"
          />
          <p id="ayuda-potencia-nominal" class="text-[11px] text-dm-text-muted mt-1">
            Vacío: se confirma la potencia tal como la detectó el sistema.
          </p>
        </div>

        <div>
          <label
            for="tolerancia-inferida"
            class="block text-xs font-semibold text-dm-text-muted mb-1"
          >
            Tolerancia (kW), opcional
          </label>
          <input
            id="tolerancia-inferida"
            v-model="toleranciaKw"
            type="number"
            min="0"
            step="0.1"
            aria-describedby="ayuda-tolerancia"
            data-test="input-tolerancia-inferida"
            class="w-full rounded-xl border border-dm-border-1 bg-dm-surface-1 px-4 py-3 text-sm text-dm-text-0 outline-none transition focus:border-dm-primary focus:ring-2 focus:ring-dm-primary/50"
          />
          <p id="ayuda-tolerancia" class="text-[11px] text-dm-text-muted mt-1">
            No puede superar a la potencia nominal.
          </p>
        </div>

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
            aria-describedby="ayuda-umbral-marcha"
            data-test="input-umbral-marcha-inferida"
            class="w-full rounded-xl border border-dm-border-1 bg-dm-surface-1 px-4 py-3 text-sm text-dm-text-0 outline-none transition focus:border-dm-primary focus:ring-2 focus:ring-dm-primary/50"
            placeholder="Ej: 75000"
          />
          <p id="ayuda-umbral-marcha" class="text-[11px] text-dm-text-muted mt-1">
            Calculado automáticamente al ~75% de la potencia detectada para discriminar marcha en
            vacío vs. parada.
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
        <p
          v-if="errorServidor"
          class="text-xs text-dm-error font-medium"
          role="alert"
          data-test="error-servidor"
        >
          {{ errorServidor }}
        </p>

        <p
          v-if="!puedeEscribir"
          class="text-xs text-dm-text-muted"
          data-test="aviso-sin-permiso-confirmar"
        >
          Solo un operador o un superadmin puede confirmar firmas. Podés revisar los datos y cerrar
          esta ventana.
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
            v-if="puedeEscribir"
            tipo="submit"
            variante="primario"
            data-test="btn-confirmar-alta-maquina"
            :cargando="guardando"
          >
            Confirmar y dar de alta
          </BaseButton>
        </div>
      </form>
    </div>
  </div>
</template>
