<script setup lang="ts">
import { ref } from 'vue'

import { ApiError } from '@/core/http/client'
import { enviarMensaje } from '@/core/services/asistencia'
import type { Caso } from '@/core/types/asistencia'
import EnlaceWhatsapp from '@/features/asistencia/components/EnlaceWhatsapp.vue'
import { LARGO_MAXIMO_MENSAJE, textoEspera } from '@/features/asistencia/dominio/asistencia'
import BaseButton from '@/shared/ui/BaseButton.vue'

const props = defineProps<{ casoId: string; resuelto: boolean }>()
const emit = defineEmits<{
  enviado: [caso: Caso]
  /** El servidor ya tenía un mensaje con esta clave: hay que volver a traer el caso. */
  yaRegistrado: []
}>()

const texto = ref('')
const enviando = ref(false)
const error = ref<string | null>(null)
const aviso = ref('')
// Igual que al crear el caso: se conserva al reintentar para no duplicar el mensaje.
let claveEnvio = crypto.randomUUID()

function explicar(e: unknown): string {
  const { status, codigo, retryAfterSegundos } = e instanceof ApiError ? e : new ApiError('')
  if (codigo === 'canal_apagado')
    return 'Ahora no se puede escribir desde acá. Tu mensaje sigue en el campo: podés copiarlo y mandarlo por WhatsApp.'
  if (status === 409)
    return 'Tu mensaje anterior ya había quedado registrado: está en la conversación. Si este es otro, volvé a enviarlo.'
  if (status === 429)
    return `Enviaste muchos mensajes seguidos. ${textoEspera(retryAfterSegundos)} Tu mensaje sigue acá.`
  return 'No se pudo enviar. Tu mensaje sigue acá.'
}

async function enviar(): Promise<void> {
  const limpio = texto.value.trim()
  if (!limpio || enviando.value) return
  enviando.value = true
  error.value = null
  aviso.value = ''
  try {
    const caso = await enviarMensaje(props.casoId, { texto: limpio, clave_envio: claveEnvio })
    claveEnvio = crypto.randomUUID()
    texto.value = ''
    aviso.value = 'Mensaje guardado.'
    emit('enviado', caso)
  } catch (e) {
    error.value = explicar(e)
    if (e instanceof ApiError && e.status === 409 && e.codigo !== 'canal_apagado') {
      claveEnvio = crypto.randomUUID()
      emit('yaRegistrado')
    }
  } finally {
    enviando.value = false
  }
}
</script>

<template>
  <form data-test="form-mensaje" class="mt-4" @submit.prevent="enviar">
    <p v-if="resuelto" class="mb-2">Este caso está resuelto. Si escribís, se vuelve a abrir.</p>
    <label for="caso-mensaje" class="mb-1 block font-semibold">Escribile a DataMaq</label>
    <!-- Durante el envío no se deshabilita nada: el foco se perdería. El doble envío lo frena `enviar`. -->
    <textarea
      id="caso-mensaje"
      v-model="texto"
      required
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
      >{{ enviando ? 'Enviando…' : error ? 'Reintentar' : 'Enviar' }}</BaseButton
    >
    <p role="status" class="mt-1 text-dm-success">{{ aviso }}</p>
    <template v-if="error">
      <p role="alert" data-test="error-mensaje" class="text-dm-danger">{{ error }}</p>
      <EnlaceWhatsapp />
    </template>
  </form>
</template>
