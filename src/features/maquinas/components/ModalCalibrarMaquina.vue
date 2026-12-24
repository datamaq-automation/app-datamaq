<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import type { HistogramaPotencia, Maquina, MaquinaUpdate } from '@/core/types/maquina'
import { useMaquinasStore } from '@/features/maquinas/stores/maquinas'
import { calcularBarrasPorSlot, redondearMaximoLimpio } from '@/shared/charts/escalas'
import { crearLayoutGrafico } from '@/shared/charts/layout'
import BaseButton from '@/shared/ui/BaseButton.vue'

const props = defineProps<{
  abierto: boolean
  maquina: Maquina | null
  guardando?: boolean
  /** Motivo por el que falló el último intento. Lo informa el padre. */
  errorServidor?: string | null
}>()

const emit = defineEmits<{
  cerrar: []
  guardar: [payload: MaquinaUpdate]
}>()

const maquinasStore = useMaquinasStore()

const umbralW = ref<string | number>('')
const errorValidacion = ref<string | null>(null)
const cargandoHistograma = ref(false)
const errorHistograma = ref<string | null>(null)
const histograma = ref<HistogramaPotencia | null>(null)

async function cargarHistograma(maquinaId: string): Promise<void> {
  cargandoHistograma.value = true
  errorHistograma.value = null
  histograma.value = null
  try {
    histograma.value = await maquinasStore.obtenerHistograma(maquinaId)
    if (histograma.value.umbral_sugerido_w !== null) {
      umbralW.value = String(Math.round(histograma.value.umbral_sugerido_w))
    }
  } catch (e) {
    errorHistograma.value =
      e instanceof Error ? e.message : 'No se pudo calcular el histograma de potencia.'
  } finally {
    cargandoHistograma.value = false
  }
}

watch(
  () => props.maquina,
  (maquina) => {
    if (!maquina) return
    umbralW.value = maquina.umbral_marcha_w ? String(Math.round(maquina.umbral_marcha_w)) : ''
    errorValidacion.value = null
    cargarHistograma(maquina.id)
  },
  { immediate: true },
)

watch(
  () => props.abierto,
  (abierto) => {
    if (typeof document !== 'undefined') {
      document.body.style.overflow = abierto ? 'hidden' : ''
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

const layout = crearLayoutGrafico({
  ancho: 400,
  alto: 120,
  paddingTop: 8,
  paddingBottom: 8,
  paddingLeft: 8,
  paddingRight: 8,
})

const barrasHistograma = computed(() => {
  const h = histograma.value
  if (!h || h.frecuencias.length === 0) return []
  const max = redondearMaximoLimpio(Math.max(...h.frecuencias), 1)
  return calcularBarrasPorSlot(
    h.frecuencias.map((f, idx) => ({ frecuencia: f, idx })),
    layout,
    (item) => (item.frecuencia / max) * layout.plotHeight,
    { anchoBarraRatio: 0.85, minBarWidth: 1, maxBarWidth: 20, minHeight: 1 },
  )
})

function enviarFormulario(): void {
  const raw = umbralW.value
  const vacio = typeof raw === 'string' && raw.trim() === ''
  const num = typeof raw === 'number' ? raw : Number(raw)
  if (vacio || Number.isNaN(num) || num < 0) {
    errorValidacion.value = 'El umbral de marcha debe ser un número mayor o igual a 0.'
    return
  }
  errorValidacion.value = null
  emit('guardar', { umbral_marcha_w: num })
}
</script>

<template>
  <div
    v-if="abierto"
    class="fixed inset-0 z-50 flex items-center justify-center p-4"
    role="dialog"
    aria-modal="true"
    aria-labelledby="titulo-modal-calibrar"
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
        <h3 id="titulo-modal-calibrar" class="text-base font-semibold text-dm-text-0">
          Calibrar Umbral de Marcha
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

      <p class="text-xs text-dm-text-muted">
        Máquina: <span class="font-mono text-dm-text-0">{{ maquina?.nombre }}</span>
      </p>

      <div
        v-if="cargandoHistograma"
        class="flex h-24 items-center justify-center text-xs text-dm-text-muted animate-pulse"
      >
        Analizando historial de potencia...
      </div>

      <div
        v-else-if="errorHistograma"
        class="rounded-lg bg-dm-warning/10 p-2 text-xs text-dm-warning"
        data-test="calibrar-error-histograma"
      >
        {{ errorHistograma }} Podés cargar el umbral manualmente igual.
      </div>

      <div v-else-if="histograma" class="space-y-1" data-test="calibrar-histograma">
        <svg
          :viewBox="`0 0 ${layout.ancho} ${layout.alto}`"
          preserveAspectRatio="none"
          class="h-20 w-full"
          role="img"
          aria-label="Histograma de potencia del medidor"
        >
          <rect
            v-for="(barra, idx) in barrasHistograma"
            :key="idx"
            :x="barra.x"
            :y="barra.y"
            :width="barra.width"
            :height="barra.height"
            fill="var(--color-dm-primary)"
            opacity="0.75"
          />
        </svg>
        <p class="text-[11px] text-dm-text-muted">
          {{ histograma.cantidad_lecturas }} lecturas de los últimos
          {{ histograma.dias_analizados }} días.
          <span v-if="histograma.umbral_sugerido_w !== null">
            Umbral sugerido: {{ Math.round(histograma.umbral_sugerido_w) }} W.
          </span>
          <span v-else>Sin sugerencia automática todavía (pocos datos).</span>
        </p>
      </div>

      <form class="space-y-4 text-xs" @submit.prevent="enviarFormulario">
        <div class="space-y-1">
          <label for="umbral-marcha" class="block font-semibold text-dm-text-muted">
            Umbral de marcha (W)
          </label>
          <input
            id="umbral-marcha"
            v-model="umbralW"
            type="number"
            step="1"
            min="0"
            data-test="input-umbral-marcha"
            placeholder="Ej: 350"
            class="w-full rounded-xl border border-dm-border-0 bg-dm-surface-0 px-3 py-2 text-sm text-dm-text-0 outline-none focus:border-dm-primary focus:ring-2 focus:ring-dm-primary/50"
          />
          <p class="text-[11px] text-dm-text-muted">
            Por encima de este valor la máquina se considera en marcha; por debajo, parada.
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
            {{ maquina?.esta_calibrada ? 'Cancelar' : 'Calibrar después' }}
          </BaseButton>
          <BaseButton
            tipo="submit"
            variante="primario"
            :deshabilitado="guardando"
            class="py-2 text-xs"
          >
            {{ guardando ? 'Guardando...' : 'Guardar Calibración' }}
          </BaseButton>
        </div>
      </form>
    </div>
  </div>
</template>
