<script setup lang="ts">
import { computed, ref } from 'vue'

import { ApiError } from '@/core/http/client'
import type { ContenidoMensaje, MensajeCaso, Opcion, PedidoMensaje } from '@/core/types/asistencia'
import EnlaceWhatsapp from '@/features/asistencia/components/EnlaceWhatsapp.vue'
import {
  LARGO_MAXIMO_MENSAJE,
  PLAZO_RESPUESTA,
  textoEspera,
} from '@/features/asistencia/dominio/asistencia'
import BaseButton from '@/shared/ui/BaseButton.vue'

const props = defineProps<{
  resuelto: boolean
  /** Las del último mensaje del asistente. */
  opciones: Opcion[]
  /** Devuelve la conversación como quedó. */
  enviarMensaje: (pedido: PedidoMensaje) => Promise<MensajeCaso[]>
}>()
const emit = defineEmits<{
  /** `porOpcion`: el botón elegido desaparece y hay que llevar el foco a la respuesta. */
  enviado: [mensajes: MensajeCaso[], porOpcion: boolean]
  /** Lo que se ve quedó viejo: hay que volver a traerlo. */
  recargar: []
}>()

const texto = defineModel<string>({ required: true })
const enviando = ref(false)
const elegida = ref<string | null>(null)
/** La que falló, si todavía se ofrece. */
const aReintentar = computed(() => props.opciones.find((o) => o.valor === elegida.value))
const error = ref<string | null>(null)
const aviso = ref('')
/** La respuesta ya está a la vista: el aviso es para quien usa lector de pantalla. */
const contesto = ref(false)
// Igual que al crear el caso: se conserva al reintentar para no duplicar el mensaje.
let claveEnvio = crypto.randomUUID()

function explicar(e: unknown): string {
  const { status, codigo, retryAfterSegundos } = e instanceof ApiError ? e : new ApiError('')
  if (codigo === 'canal_apagado')
    return 'Ahora no se puede escribir desde acá. Tu mensaje sigue en el campo: podés copiarlo y mandarlo por WhatsApp.'
  if (codigo === 'conversacion_no_encontrada' || codigo === 'conversacion_cerrada')
    return 'Esta conversación se había cerrado. Podés empezar otra desde acá.'
  if (status === 409)
    return 'Tu mensaje anterior ya había quedado registrado: está en la conversación. Si este es otro, volvé a enviarlo.'
  if (status === 429)
    return `Enviaste muchos mensajes seguidos. ${textoEspera(retryAfterSegundos)} Tu mensaje sigue acá.`
  return elegida.value === null ? 'No se pudo enviar. Tu mensaje sigue acá.' : 'No se pudo enviar.'
}

async function enviar(contenido: ContenidoMensaje): Promise<void> {
  if (enviando.value) return
  const porOpcion = 'valor' in contenido
  const reabre = props.resuelto
  const nueva = porOpcion ? contenido.valor : null
  // Cambiar de respuesta después de una falla es otro mensaje.
  if (nueva !== elegida.value) claveEnvio = crypto.randomUUID()
  elegida.value = nueva
  enviando.value = true
  error.value = null
  aviso.value = ''
  try {
    const mensajes = await props.enviarMensaje({ ...contenido, clave_envio: claveEnvio })
    claveEnvio = crypto.randomUUID()
    elegida.value = null
    if (!porOpcion) texto.value = ''
    contesto.value = mensajes.at(-1)?.autor === 'asistente'
    // Una opción elegida cuando ya atendía una persona no agrega ningún mensaje.
    if (contesto.value) aviso.value = 'El asistente respondió.'
    else if (reabre) aviso.value = `Mensaje guardado. El caso se volvió a abrir. ${PLAZO_RESPUESTA}`
    else if (!porOpcion) aviso.value = 'Mensaje guardado.'
    emit('enviado', mensajes, porOpcion)
  } catch (e) {
    error.value = explicar(e)
    if (!(e instanceof ApiError) || e.codigo === 'canal_apagado') return
    if (e.status === 409 || e.codigo === 'conversacion_no_encontrada') {
      claveEnvio = crypto.randomUUID()
      emit('recargar')
    }
  } finally {
    enviando.value = false
  }
}
/** Sin texto, «Reintentar» repite la opción que falló. */
function enviarFormulario(): void {
  const limpio = texto.value.trim()
  if (limpio) void enviar({ texto: limpio })
  else if (aReintentar.value) void enviar({ valor: aReintentar.value.valor })
}
</script>

<template>
  <form data-test="form-mensaje" class="relative mt-4" @submit.prevent="enviarFormulario">
    <div v-if="opciones.length > 0" role="group" aria-label="Opciones para responder" class="mb-4">
      <button
        v-for="opcion in opciones"
        :key="opcion.valor"
        type="button"
        data-test="opcion"
        :aria-disabled="enviando"
        class="mb-2 block min-h-[48px] w-full cursor-pointer rounded-xl border border-dm-primary px-3 py-2 text-left font-semibold text-dm-text-0 hover:bg-dm-primary/10"
        @click="enviar({ valor: opcion.valor })"
      >
        {{ enviando && elegida === opcion.valor ? 'Enviando…' : opcion.titulo }}
      </button>
    </div>
    <p v-if="resuelto" class="mb-2">Este caso está resuelto. Si escribís, se vuelve a abrir.</p>
    <label for="caso-mensaje" class="mb-1 block font-semibold">{{
      opciones.length > 0 ? 'O escribí tu mensaje' : 'Escribí tu mensaje'
    }}</label>
    <!-- Durante el envío no se deshabilita nada: el foco se perdería. El doble envío lo frena `enviar`. -->
    <textarea
      id="caso-mensaje"
      v-model="texto"
      rows="3"
      :readonly="enviando"
      :maxlength="LARGO_MAXIMO_MENSAJE"
      class="min-h-[48px] w-full scroll-mt-20 rounded-xl border border-dm-border-0 bg-dm-surface-1 px-3 py-2 text-base text-dm-text-0 outline-none transition focus:border-dm-primary focus:ring-2 focus:ring-dm-primary/50"
    />
    <p
      v-if="texto.length > LARGO_MAXIMO_MENSAJE * 0.9"
      data-test="largo-mensaje"
      class="text-xs text-dm-text-muted"
    >
      {{ texto.length }} de {{ LARGO_MAXIMO_MENSAJE }} caracteres
    </p>
    <BaseButton
      tipo="submit"
      class="mt-2"
      data-test="btn-enviar-mensaje"
      :aria-disabled="enviando"
      >{{
        enviando && elegida === null ? 'Enviando…' : error ? 'Reintentar' : 'Enviar'
      }}</BaseButton
    >
    <p role="status" :class="contesto ? 'sr-only' : 'mt-1 text-dm-success'">{{ aviso }}</p>
    <template v-if="error">
      <p role="alert" data-test="error-mensaje" class="text-dm-danger">{{ error }}</p>
      <EnlaceWhatsapp />
    </template>
  </form>
</template>
