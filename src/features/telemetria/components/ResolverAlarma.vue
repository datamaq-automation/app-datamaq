<script setup lang="ts">
import { nextTick, ref, watch } from 'vue'

/**
 * Resolver una alarma desde el teléfono, con confirmación en la fila: cierra la alarma para toda la
 * planta y es fácil tocar sin querer.
 */
const props = defineProps<{
  mensaje: string
  enviando: boolean
  error: string | null
}>()
const emit = defineEmits<{ confirmar: [] }>()

const confirmando = ref(false)
const botonResolver = ref<HTMLButtonElement | null>(null)
const botonSi = ref<HTMLButtonElement | null>(null)
const botonNo = ref<HTMLButtonElement | null>(null)

async function preguntar(): Promise<void> {
  confirmando.value = true
  await nextTick()
  botonNo.value?.focus()
}
async function cancelar(): Promise<void> {
  if (props.enviando) return
  confirmando.value = false
  await nextTick()
  botonResolver.value?.focus()
}
// Al deshabilitarse durante el envío, el botón pierde el foco: si falla, se le devuelve.
watch(
  () => props.enviando,
  async (enviando) => {
    if (enviando) return
    await nextTick()
    botonSi.value?.focus()
  },
)

const CLASE_BOTON =
  'min-h-[48px] min-w-[48px] cursor-pointer touch-manipulation px-2 font-semibold text-dm-text-0 underline underline-offset-4 disabled:cursor-not-allowed disabled:opacity-50'
</script>

<template>
  <button
    v-if="!confirmando"
    ref="botonResolver"
    type="button"
    data-test="resolver-alarma"
    :aria-label="`Resolver: ${mensaje}`"
    :class="CLASE_BOTON"
    @click="preguntar"
  >
    Resolver
  </button>
  <!-- La pregunta ocupa su propia línea: un doble toque en «Resolver» no cae sobre «Sí». -->
  <div
    v-else
    role="group"
    :aria-label="`Confirmar: ${mensaje}`"
    data-test="confirmar-resolver"
    class="order-first w-full"
    @keydown.escape="cancelar"
  >
    <p class="flex min-h-[48px] items-center">¿Resolver para toda la planta?</p>
    <div class="flex gap-4">
      <button
        ref="botonSi"
        type="button"
        data-test="resolver-si"
        :disabled="enviando"
        :class="CLASE_BOTON"
        @click="emit('confirmar')"
      >
        {{ enviando ? 'Resolviendo…' : 'Sí' }}
      </button>
      <button
        ref="botonNo"
        type="button"
        data-test="resolver-no"
        :disabled="enviando"
        :class="CLASE_BOTON"
        @click="cancelar"
      >
        No
      </button>
    </div>
    <p v-if="error" role="alert" class="text-dm-danger">No se pudo resolver. {{ error }}</p>
  </div>
</template>
