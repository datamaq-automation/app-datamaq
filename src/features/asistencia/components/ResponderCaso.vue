<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'

import { ApiError } from '@/core/http/client'
import type { ContenidoMensaje, MensajeCaso, Opcion, PedidoMensaje } from '@/core/types/asistencia'
import EnlaceWhatsapp from '@/features/asistencia/components/EnlaceWhatsapp.vue'
import {
  LARGO_MAXIMO_MENSAJE,
  PLAZO_RESPUESTA,
  textoEspera,
} from '@/features/asistencia/dominio/asistencia'
import BaseIcono from '@/shared/ui/BaseIcono.vue'

const props = defineProps<{
  resuelto: boolean
  /** Las del último mensaje del asistente. */
  opciones: Opcion[]
  /** Valor de la opción que corresponde a donde estaba la persona. */
  destacada?: string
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
const campo = ref<HTMLTextAreaElement | null>(null)
/** Una línea que crece con el texto; el tope lo pone la clase. */
function ajustarAlto(): void {
  if (!campo.value) return
  campo.value.style.height = 'auto'
  campo.value.style.height = `${campo.value.scrollHeight + 2}px`
}
watch(texto, ajustarAlto, { flush: 'post' })
onMounted(ajustarAlto)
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
  if (codigo === 'conversacion_con_persona')
    return 'Ya hay alguien de DataMaq en la conversación que tenías abierta. No se envió nada.'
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
    // No se guardó nada: quien muestra el chat ofrece seguir en la que ya atiende una persona.
    if (e.codigo === 'conversacion_con_persona') return
    if (e.status === 409 || e.codigo === 'conversacion_no_encontrada') {
      claveEnvio = crypto.randomUUID()
      emit('recargar')
    }
  } finally {
    enviando.value = false
  }
}
const rotulo = computed(() =>
  props.opciones.length > 0 ? 'O escribí tu mensaje' : 'Escribí tu mensaje',
)
/** Sin texto, «Reintentar» repite la opción que falló. */
function enviarFormulario(): void {
  const limpio = texto.value.trim()
  if (limpio) void enviar({ texto: limpio })
  else if (aReintentar.value) void enviar({ valor: aReintentar.value.valor })
}
</script>

<template>
  <form
    data-test="form-mensaje"
    class="relative shrink-0 border-t border-dm-text-0/10 bg-dm-surface-0 px-2 pt-2 pb-[calc(0.5rem+env(safe-area-inset-bottom))]"
    @submit.prevent="enviarFormulario"
  >
    <!-- Con el teclado abierto se desplazan las opciones antes que tapar la conversación. -->
    <div
      v-if="opciones.length > 0"
      role="group"
      aria-label="Opciones para responder"
      class="mb-2 grid max-h-[max(7rem,calc(var(--chat-alto,60dvh)*0.35))] auto-rows-max gap-2 overflow-y-auto p-0.5"
    >
      <button
        v-for="opcion in opciones"
        :key="opcion.valor"
        type="button"
        data-test="opcion"
        :aria-disabled="enviando"
        class="min-h-[48px] cursor-pointer rounded-xl border border-dm-primary px-3 py-2 font-semibold"
        :class="
          opcion.valor === destacada
            ? 'bg-dm-primary text-dm-on-primary hover:bg-dm-primary-hover'
            : 'text-dm-text-0 hover:bg-dm-primary/10'
        "
        @click="enviar({ valor: opcion.valor })"
      >
        {{ enviando && elegida === opcion.valor ? 'Enviando…' : opcion.titulo }}
      </button>
    </div>
    <p v-if="resuelto" class="mb-2 px-1">
      Este caso está resuelto. Si escribís, se vuelve a abrir.
    </p>
    <div v-if="error" class="px-1">
      <p role="alert" data-test="error-mensaje" class="text-dm-danger">{{ error }}</p>
      <EnlaceWhatsapp />
    </div>
    <p role="status" :class="contesto || !aviso ? 'sr-only' : 'mb-2 px-1 text-dm-success'">
      {{ aviso }}
    </p>
    <label for="caso-mensaje" class="sr-only">{{ rotulo }}</label>
    <div class="flex items-end gap-2">
      <!-- Durante el envío no se deshabilita nada: el foco se perdería. El doble envío lo frena `enviar`. -->
      <textarea
        id="caso-mensaje"
        ref="campo"
        v-model="texto"
        rows="1"
        :placeholder="rotulo"
        :readonly="enviando"
        :maxlength="LARGO_MAXIMO_MENSAJE"
        class="max-h-32 min-h-[48px] min-w-0 flex-1 resize-none rounded-3xl border border-dm-border-0 bg-dm-surface-1 px-4 py-[11px] text-base text-dm-text-0 outline-none transition-colors placeholder:text-dm-text-muted placeholder:opacity-100 focus:border-dm-primary focus:ring-2 focus:ring-dm-primary/50"
      />
      <button
        type="submit"
        data-test="btn-enviar-mensaje"
        :aria-disabled="enviando"
        class="grid min-h-[48px] min-w-[48px] shrink-0 cursor-pointer touch-manipulation place-items-center rounded-full bg-dm-primary font-semibold text-dm-on-primary hover:bg-dm-primary-hover focus-visible:ring-2 focus-visible:ring-dm-text-0"
        :class="{ 'px-4': error }"
      >
        <template v-if="error">Reintentar</template>
        <template v-else>
          <BaseIcono nombre="enviar" class="text-lg" />
          <span class="sr-only">{{ enviando && elegida === null ? 'Enviando…' : 'Enviar' }}</span>
        </template>
      </button>
    </div>
    <p
      v-if="texto.length > LARGO_MAXIMO_MENSAJE * 0.9"
      data-test="largo-mensaje"
      class="mt-1 px-1 text-xs text-dm-text-muted"
    >
      {{ texto.length }} de {{ LARGO_MAXIMO_MENSAJE }} caracteres
    </p>
  </form>
</template>
