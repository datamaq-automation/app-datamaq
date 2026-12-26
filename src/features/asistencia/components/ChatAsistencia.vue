<script setup lang="ts">
import { nextTick, onMounted, ref } from 'vue'

import type { ContextoConversacion, MensajeCaso, PedidoMensaje } from '@/core/types/asistencia'
import ConversacionCaso from '@/features/asistencia/components/ConversacionCaso.vue'
import EnlaceWhatsapp from '@/features/asistencia/components/EnlaceWhatsapp.vue'
import SinNovedades from '@/features/asistencia/components/SinNovedades.vue'
import { useHiloEnVivo } from '@/features/asistencia/composables/useHiloEnVivo'
import { useAsistenciaStore } from '@/features/asistencia/stores/asistencia'

/** Conversación con el asistente y, después del pase, con una persona. La usan el panel y el teléfono. */
const props = defineProps<{
  contexto: ContextoConversacion
  /** Retomar también un caso, y no solo lo empezado con el asistente. */
  conCasos: boolean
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
async function enviar(pedido: PedidoMensaje): Promise<MensajeCaso[]> {
  const mensajes = await store.enviar(pedido, props.contexto)
  invalidar()
  return mensajes
}
const raiz = ref<HTMLElement | null>(null)
async function empezarOtra(): Promise<void> {
  invalidar()
  store.empezarOtra()
  await nextTick()
  raiz.value?.querySelector('textarea')?.focus()
}
onMounted(async () => {
  if (store.casoId !== null) await refrescar(true)
  else await store.retomar(props.conCasos)
  emit('listo')
})
</script>

<template>
  <p v-if="store.cargando" role="status" class="flex-1 p-3 text-dm-text-muted">Cargando…</p>
  <div v-else ref="raiz" class="flex min-h-0 flex-1 flex-col">
    <!-- La clave no cambia al crearse el caso: el foco y el hilo siguen donde estaban. -->
    <ConversacionCaso
      :key="store.turno"
      v-model:borrador="store.borrador"
      :caso="store.caso"
      :conversacion="store.conversacion"
      :inicio="store.inicio"
      :es-superadmin="false"
      :enviar-mensaje="enviar"
      @recargar="refrescar(true)"
      @empezar-otra="empezarOtra"
    >
      <template #antes
        ><p class="text-center"><EnlaceWhatsapp /></p
      ></template>
      <template v-if="huboFalla" #despues><SinNovedades @reintentar="refrescar(true)" /></template>
    </ConversacionCaso>
  </div>
</template>
