<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'

import { useInactividad } from '@/features/auth/composables/useInactividad'
import BaseButton from '@/shared/ui/BaseButton.vue'

const props = defineProps<{
  abierto?: boolean
  segundosRestantes?: number
}>()

const emit = defineEmits<{
  (e: 'extender'): void
}>()

// Si no se inyecta prop 'abierto', consume useInactividad directamente como singleton/composable
const inactividad = props.abierto === undefined ? useInactividad() : null

const esVisible = computed(() => {
  if (props.abierto !== undefined) {
    return props.abierto
  }
  return Boolean(inactividad?.mostrarModalAdvertencia.value)
})

const segundos = computed(() => {
  if (props.segundosRestantes !== undefined) {
    return props.segundosRestantes
  }
  return inactividad?.segundosRestantes.value ?? 0
})

const tiempoFormateado = computed(() => {
  const s = Math.max(0, segundos.value)
  const minutos = Math.floor(s / 60)
  const segs = s % 60
  return `${String(minutos).padStart(2, '0')}:${String(segs).padStart(2, '0')}`
})

const botonRef = ref<{ $el?: HTMLElement } | HTMLElement | null>(null)

watch(esVisible, async (visible) => {
  if (visible) {
    await nextTick()
    const elemento = botonRef.value
    if (elemento && 'focus' in elemento && typeof elemento.focus === 'function') {
      elemento.focus()
    } else if (elemento && '$el' in elemento && elemento.$el) {
      elemento.$el.focus()
    }
  }
})

function manejarExtender(): void {
  if (props.abierto !== undefined) {
    emit('extender')
  } else {
    inactividad?.extenderSesion()
  }
}
</script>

<template>
  <div
    v-if="esVisible"
    class="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
    role="alertdialog"
    aria-modal="true"
    aria-labelledby="titulo-inactividad"
    aria-describedby="desc-inactividad"
    data-test="modal-inactividad"
  >
    <div
      class="w-full max-w-md rounded-2xl border-2 border-dm-warning/60 bg-dm-surface-0 p-6 shadow-2xl space-y-5"
    >
      <div class="flex items-center gap-3 border-b border-dm-border-0/50 pb-3">
        <div
          class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-dm-warning/20 text-dm-warning"
          aria-hidden="true"
        >
          <!-- Ícono de advertencia industrial ISA-101 -->
          <svg class="h-6 w-6" viewBox="0 0 24 24" fill="none" stroke="currentColor">
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="2"
              d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
            />
          </svg>
        </div>
        <h2 id="titulo-inactividad" class="text-lg font-bold text-dm-text-0">
          Aviso de Inactividad
        </h2>
      </div>

      <p id="desc-inactividad" class="text-sm font-medium text-dm-text-0">
        Tu sesión en la terminal está por expirar por inactividad
      </p>

      <!-- Panel visible de cuenta regresiva industrial -->
      <div
        class="flex flex-col items-center justify-center rounded-xl border border-dm-warning/30 bg-dm-surface-1 py-4 px-6 text-center"
      >
        <span class="text-xs uppercase tracking-wider text-dm-text-muted">
          Tiempo restante para cierre forzoso
        </span>
        <span
          class="mt-1 font-mono text-4xl font-extrabold text-dm-warning tracking-tight"
          data-test="contador-inactividad"
          aria-live="polite"
        >
          {{ tiempoFormateado }}
        </span>
      </div>

      <div class="pt-2 border-t border-dm-border-0/50">
        <BaseButton
          ref="botonRef"
          tipo="button"
          variante="primario"
          class="min-h-[48px] min-w-[48px] w-full text-base font-bold shadow-md cursor-pointer"
          data-test="boton-extender-sesion"
          @click="manejarExtender"
        >
          Continuar trabajando
        </BaseButton>
      </div>
    </div>
  </div>
</template>
