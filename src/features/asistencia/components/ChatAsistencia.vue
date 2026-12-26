<script setup lang="ts">
import { computed, nextTick, onMounted, ref } from 'vue'

import { ApiError } from '@/core/http/client'
import type {
  ContextoConversacion,
  MensajeCaso,
  MotivoAsistencia,
  PedidoMensaje,
} from '@/core/types/asistencia'
import ConversacionCaso from '@/features/asistencia/components/ConversacionCaso.vue'
import EnlaceWhatsapp from '@/features/asistencia/components/EnlaceWhatsapp.vue'
import SinNovedades from '@/features/asistencia/components/SinNovedades.vue'
import { useHiloEnVivo } from '@/features/asistencia/composables/useHiloEnVivo'
import { useAsistenciaStore } from '@/features/asistencia/stores/asistencia'
import BaseButton from '@/shared/ui/BaseButton.vue'

/** Conversación con el asistente y, después del pase, con una persona. La usan el panel y el teléfono. */
const props = defineProps<{
  contexto: ContextoConversacion
  /** Retomar también un caso, y no solo lo empezado con el asistente. */
  conCasos: boolean
  motivo?: MotivoAsistencia | null
  nombreEquipo?: string | null
}>()
const emit = defineEmits<{ listo: [] }>()

const store = useAsistenciaStore()
const { huboFalla, invalidar, refrescar } = useHiloEnVivo({
  pedir: () => store.pedir(),
  aplicar: (hilo) => store.aplicar(hilo),
  // También con el asistente: el aviso puede ser que la tomó una persona.
  activo: () => store.conversacion !== null || store.caso !== null,
  esDeEsta: ({ conversacion_id, caso_id }) =>
    conversacion_id === store.conversacion?.id || (caso_id !== null && caso_id === store.casoId),
})
/** Se quiso empezar otra, pero en la abierta ya atiende una persona: no se guardó nada. */
const conPersona = ref(false)
async function enviar(pedido: PedidoMensaje): Promise<MensajeCaso[]> {
  try {
    const mensajes = await store.enviar(pedido, props.contexto)
    invalidar()
    return mensajes
  } catch (e) {
    if (e instanceof ApiError && e.codigo === 'conversacion_con_persona') conPersona.value = true
    throw e
  }
}
/** El servidor sigue en la conversación sin terminar y no toma el equipo de donde se viene ahora. */
const retomada = ref(false)
const nombre = computed(() => props.nombreEquipo ?? 'el equipo que elegiste')
/** Con el asistente en la anterior hay que elegir: escribir ahí iría con el equipo viejo. */
const eligio = ref(false)
const porElegir = computed(
  () =>
    retomada.value &&
    !eligio.value &&
    props.contexto.dispositivo_id !== undefined &&
    store.conversacion?.atiende === 'asistente' &&
    store.conversacion.puede_escribir,
)
async function enfocar(): Promise<void> {
  await nextTick()
  raiz.value?.querySelector('textarea')?.focus()
}
async function consultarNueva(): Promise<void> {
  invalidar()
  store.consultarNueva()
  retomada.value = false
  await enfocar()
}
async function seguirAnterior(): Promise<void> {
  eligio.value = true
  if (conPersona.value) {
    conPersona.value = false
    invalidar()
    await store.retomar(false)
    retomada.value = true
  }
  await enfocar()
}
const equipo = computed(() => {
  if (!props.contexto.dispositivo_id) return null
  return retomada.value
    ? `Ya tenías esta conversación abierta: puede ser por otro equipo, no por ${nombre.value}.`
    : `Consulta por ${nombre.value}`
})
const raiz = ref<HTMLElement | null>(null)
async function empezarOtra(): Promise<void> {
  invalidar()
  store.empezarOtra()
  retomada.value = false
  await nextTick()
  raiz.value?.querySelector('textarea')?.focus()
}
onMounted(async () => {
  if (store.casoId !== null) await refrescar(true)
  else await store.retomar(props.conCasos)
  retomada.value = store.conversacion !== null || store.caso !== null
  emit('listo')
})
</script>

<template>
  <p v-if="store.cargando" role="status" class="flex-1 p-3 text-dm-text-muted">Cargando…</p>
  <div v-else ref="raiz" class="flex min-h-0 flex-1 flex-col">
    <p
      v-if="equipo"
      data-test="consulta-equipo"
      class="shrink-0 border-b border-dm-text-0/10 px-3 py-2 break-words"
    >
      {{ equipo }}
    </p>
    <!-- La clave no cambia al crearse el caso: el foco y el hilo siguen donde estaban. -->
    <ConversacionCaso
      :key="store.turno"
      v-model:borrador="store.borrador"
      :caso="store.caso"
      :conversacion="store.conversacion"
      :inicio="store.inicio"
      :motivo="motivo"
      :es-superadmin="false"
      :enviar-mensaje="enviar"
      @recargar="refrescar(true)"
      @empezar-otra="empezarOtra"
    >
      <template #antes
        ><p class="text-center"><EnlaceWhatsapp /></p
      ></template>
      <template v-if="conPersona || porElegir" #pie>
        <div
          data-test="elegir-conversacion"
          class="grid shrink-0 gap-2 border-t border-dm-text-0/10 bg-dm-surface-0 p-2 pb-[calc(0.5rem+env(safe-area-inset-bottom))]"
        >
          <p v-if="conPersona" role="alert" class="px-1">
            Ya hay alguien de DataMaq en la conversación que tenías abierta. No se envió nada.
            {{ store.borrador.trim() ? 'Lo que escribiste sigue acá.' : '' }}
          </p>
          <BaseButton v-else data-test="consultar-nueva" @click="consultarNueva"
            >Consultar por {{ nombre }}</BaseButton
          >
          <BaseButton data-test="seguir-anterior" variante="secundario" @click="seguirAnterior">{{
            conPersona ? 'Seguir en esa conversación' : 'Seguir la anterior'
          }}</BaseButton>
        </div>
      </template>
      <template v-if="huboFalla" #despues><SinNovedades @reintentar="refrescar(true)" /></template>
    </ConversacionCaso>
  </div>
</template>
