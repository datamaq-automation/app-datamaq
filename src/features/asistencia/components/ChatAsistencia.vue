<script setup lang="ts">
import { onMounted } from 'vue'

import type { ContextoConversacion, MensajeCaso, PedidoMensaje } from '@/core/types/asistencia'
import ConversacionCaso from '@/features/asistencia/components/ConversacionCaso.vue'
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
const { fallasSeguidas, invalidar, refrescar } = useHiloEnVivo({
  pedir: () => store.pedir(),
  aplicar: (hilo) => store.aplicar(hilo),
  // El asistente contesta en el mismo envío: solo hay algo que esperar de una persona.
  activo: () => store.casoId !== null,
})
async function enviar(pedido: PedidoMensaje): Promise<MensajeCaso[]> {
  const mensajes = await store.enviar(pedido, props.contexto)
  invalidar()
  return mensajes
}
onMounted(async () => {
  if (store.casoId !== null) await refrescar(true)
  else await store.retomar(props.conCasos)
  emit('listo')
})
</script>

<template>
  <p v-if="store.cargando" role="status" class="text-dm-text-muted">Cargando…</p>
  <div v-else>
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
    />
    <p v-if="fallasSeguidas > 1" role="status" class="mb-3">
      No pudimos buscar respuestas nuevas. Lo que ves puede estar desactualizado.
    </p>
  </div>
</template>
