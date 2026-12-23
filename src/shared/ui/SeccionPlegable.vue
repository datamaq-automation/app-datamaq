<script setup lang="ts">
import { usePlegadoRecordado } from '@/shared/composables/usePlegadoRecordado'

const props = defineProps<{
  titulo: string
  /** Identifica la sección en el navegador para recordar si quedó abierta. */
  clave: string
  /** Estado inicial mientras la persona no la abra o cierre. */
  abiertoPorDefecto: boolean
  /** Sin botón y siempre abierta. */
  fija?: boolean
}>()

const abierto = usePlegadoRecordado(
  () => props.clave,
  () => props.abiertoPorDefecto,
)
</script>

<template>
  <div>
    <button
      v-if="!fija"
      type="button"
      :data-test="`btn-plegar-${clave}`"
      class="flex min-h-[48px] w-full cursor-pointer touch-manipulation items-center gap-2 text-left text-sm font-semibold text-dm-text-muted transition-colors hover:text-dm-text-0"
      :aria-expanded="abierto"
      @click="abierto = !abierto"
    >
      <svg
        class="h-4 w-4 shrink-0 transition-transform"
        :class="abierto ? 'rotate-180' : ''"
        fill="none"
        viewBox="0 0 24 24"
        stroke="currentColor"
        stroke-width="2"
        aria-hidden="true"
      >
        <path stroke-linecap="round" stroke-linejoin="round" d="M19 9l-7 7-7-7" />
      </svg>
      {{ titulo }}
    </button>
    <slot v-if="abierto || fija" />
  </div>
</template>
