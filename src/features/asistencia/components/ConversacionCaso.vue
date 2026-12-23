<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue'

import { marcarConversacionLeida, marcarLeido } from '@/core/services/asistencia'
import type {
  Caso,
  Conversacion,
  InicioAsistencia,
  MensajeCaso,
  PedidoMensaje,
} from '@/core/types/asistencia'
import EnlaceWhatsapp from '@/features/asistencia/components/EnlaceWhatsapp.vue'
import ResponderCaso from '@/features/asistencia/components/ResponderCaso.vue'
import { nombreAutor } from '@/features/asistencia/dominio/asistencia'
import BaseButton from '@/shared/ui/BaseButton.vue'
import { formatearMomento } from '@/shared/utils/format'

const props = defineProps<{
  /** `null`: todavía atiende el asistente. */
  caso: Caso | null
  conversacion?: Conversacion | null
  /** Lo que dice el asistente antes del primer mensaje. */
  inicio?: InicioAsistencia | null
  esSuperadmin: boolean
  enviarMensaje: (pedido: PedidoMensaje) => Promise<MensajeCaso[]>
}>()
const borrador = defineModel<string>('borrador', { required: true })
const emit = defineEmits<{ recargar: []; empezarOtra: [] }>()
const hilo = computed(() => props.caso ?? props.conversacion ?? null)

// Un mensaje ajeno que llega con la pantalla abierta espera a que la persona lo pida: insertarlo solo
// movería el campo mientras escribe. Los propios y los del asistente, que contesta al instante, no.
const mensajes = computed(() => hilo.value?.mensajes ?? [])
const mostrados = ref(new Set(mensajes.value.map((m) => m.id)))
const visibles = computed(() =>
  mensajes.value.filter(
    (m) => m.autor === 'yo' || m.autor === 'asistente' || mostrados.value.has(m.id),
  ),
)
const nuevos = computed(() => mensajes.value.filter((m) => !visibles.value.includes(m)))
const avisoNuevos = computed(() => {
  if (nuevos.value.length === 0) return ''
  return nuevos.value.some((m) => m.autor === 'datamaq')
    ? 'DataMaq respondió.'
    : 'Hay un mensaje nuevo.'
})

const elementos = new Map<string, HTMLElement>()
async function verNuevos(): Promise<void> {
  const primero = nuevos.value.find((m) => m.autor === 'datamaq') ?? nuevos.value[0]
  mostrados.value = new Set(mensajes.value.map((m) => m.id))
  await nextTick()
  if (primero) elementos.get(primero.id)?.focus()
}

// Si el canal se apaga con la pantalla abierta, el campo queda: puede haber un mensaje a medio escribir.
const conCampo = ref(hilo.value?.puede_escribir ?? true)
watch(
  () => hilo.value?.puede_escribir ?? true,
  (puede) => {
    if (puede) conCampo.value = true
  },
)

// Una conversación sin caso se puede cerrar; un caso, al escribir, se reabre.
const cerrada = computed(() => {
  const { conversacion } = props
  return !props.caso && conversacion?.caso_id === null && !conversacion.puede_escribir
})
const seccion = ref<HTMLElement | null>(null)
const avisoCierre = ref<HTMLElement | null>(null)
watch(
  cerrada,
  async (ahora) => {
    // El campo desaparece: si el foco estaba ahí, pasa a lo que explica por qué.
    const tenia = seccion.value?.querySelector('form')?.contains(document.activeElement)
    await nextTick()
    if (ahora && tenia) avisoCierre.value?.focus()
  },
  { flush: 'pre' },
)

const opciones = computed(() => {
  // Las opciones son del asistente: si atiende una persona no hay nada para elegir.
  if (props.caso || props.conversacion?.atiende === 'persona') return []
  if (!props.conversacion) return props.inicio?.opciones ?? []
  const ultimo = mensajes.value.at(-1)
  return ultimo?.autor === 'asistente' ? ultimo.opciones : []
})
async function alEnviar(recibidos: MensajeCaso[], porOpcion: boolean): Promise<void> {
  // Eligió una opción y ya había contestado una persona: es lo que está esperando ver.
  if (porOpcion) mostrados.value = new Set(recibidos.map((m) => m.id))
  await nextTick()
  const ultimo = recibidos.at(-1)
  const elemento = ultimo && elementos.get(ultimo.id)
  if (!elemento) return
  if (porOpcion) elemento.focus()
  else if (ultimo.autor === 'asistente') elemento.scrollIntoView({ block: 'nearest' })
}

// Una respuesta queda leída cuando entra en pantalla, no al cargar la página.
const sinLeer = computed(() => {
  const respuestas = mensajes.value.filter((m) => m.autor === 'datamaq')
  // Sin caso no se sabe cuántas faltan: se marcan todas, y repetirlo no cambia nada.
  const cantidad = props.caso?.respuestas_sin_leer ?? respuestas.length
  return cantidad > 0 ? respuestas.slice(-cantidad).map((m) => m.id) : []
})
let leidoHasta = -1
async function alEntrarEnPantalla(entradas: IntersectionObserverEntry[]): Promise<void> {
  const vistas = entradas
    .filter((e) => e.isIntersecting)
    .map((e) => (e.target as HTMLElement).dataset['mensaje'] ?? '')
    .filter((id) => sinLeer.value.includes(id))
  const posicion = (id: string) => mensajes.value.findIndex((m) => m.id === id)
  const ultima = Math.max(-1, ...vistas.map(posicion))
  const mensaje = mensajes.value[ultima]
  if (!hilo.value || !mensaje || ultima <= leidoHasta) return
  const anterior = leidoHasta
  leidoHasta = ultima
  try {
    await (props.caso ? marcarLeido : marcarConversacionLeida)(hilo.value.id, mensaje.id)
  } catch {
    // Sigue como no leída: se vuelve a intentar la próxima vez que entre en pantalla.
    leidoHasta = anterior
  }
}
const observador =
  typeof IntersectionObserver === 'undefined' ? null : new IntersectionObserver(alEntrarEnPantalla)
onBeforeUnmount(() => observador?.disconnect())

function registrar(mensaje: MensajeCaso, elemento: unknown): void {
  const previo = elementos.get(mensaje.id)
  if (elemento === previo) return
  if (previo) observador?.unobserve(previo)
  if (!(elemento instanceof HTMLElement)) {
    elementos.delete(mensaje.id)
    return
  }
  elementos.set(mensaje.id, elemento)
  if (mensaje.autor === 'datamaq') observador?.observe(elemento)
}

const CLASES: Record<string, string> = {
  datamaq: 'border-l-4 border-dm-primary bg-dm-surface-1',
  asistente: 'border-l-4 border-dm-border-0 bg-dm-surface-1',
}
const claseMensaje = (autor: string) => CLASES[autor] ?? 'border-l border-dm-border-0'
</script>

<template>
  <section
    ref="seccion"
    aria-labelledby="titulo-conversacion"
    data-test="conversacion"
    class="mb-6"
  >
    <!-- Sin alto propio y fijo arriba: no empuja ni tapa el campo, solo cubre mensajes anteriores.
         La región existe desde el principio: si aparece junto con el texto, algunos lectores no la leen. -->
    <div class="sticky top-0 z-10 h-0">
      <div
        class="flex flex-wrap items-center gap-x-3"
        :class="{
          'rounded-xl border border-dm-primary bg-dm-surface-0 px-3 shadow-lg': avisoNuevos,
        }"
      >
        <p role="status" data-test="aviso-respuesta">{{ avisoNuevos }}</p>
        <button
          v-if="avisoNuevos"
          type="button"
          data-test="ver-respuesta"
          class="min-h-[48px] cursor-pointer font-semibold underline underline-offset-4"
          @click="verNuevos"
        >
          {{ avisoNuevos === 'DataMaq respondió.' ? 'Ver respuesta' : 'Ver mensaje' }}
        </button>
      </div>
    </div>
    <!-- En el chat, el título de arriba ya lo dice. -->
    <h2 id="titulo-conversacion" :class="inicio ? 'sr-only' : 'mb-2 text-base font-semibold'">
      Conversación
    </h2>
    <ol class="flex flex-col gap-3">
      <li
        v-if="!hilo && inicio"
        data-test="mensaje"
        class="px-3 py-2"
        :class="claseMensaje('asistente')"
      >
        <p>
          <strong>{{ nombreAutor('asistente', esSuperadmin) }}</strong>
        </p>
        <p class="whitespace-pre-wrap break-words">{{ inicio.texto }}</p>
      </li>
      <li
        v-if="caso && caso.origen !== 'asistente'"
        data-test="mensaje"
        class="px-3 py-2"
        :class="claseMensaje('')"
      >
        <p class="text-dm-text-muted">
          <strong class="text-dm-text-0">{{
            nombreAutor(caso.creado_por_mi ? 'yo' : 'otra_persona', esSuperadmin)
          }}</strong>
          · {{ formatearMomento(caso.creado_en) }}
        </p>
        <p class="whitespace-pre-wrap break-words">{{ caso.descripcion }}</p>
      </li>
      <li
        v-for="mensaje in visibles"
        :key="mensaje.id"
        :ref="(elemento) => registrar(mensaje, elemento)"
        tabindex="-1"
        data-test="mensaje"
        :data-mensaje="mensaje.id"
        class="scroll-mt-4 px-3 py-2 outline-none focus:ring-2 focus:ring-dm-primary/50"
        :class="claseMensaje(mensaje.autor)"
      >
        <p class="text-dm-text-muted">
          <strong class="text-dm-text-0">{{ nombreAutor(mensaje.autor, esSuperadmin) }}</strong>
          · {{ formatearMomento(mensaje.creado_en) }}
        </p>
        <p class="whitespace-pre-wrap break-words">{{ mensaje.texto }}</p>
        <p v-if="mensaje.entrega === 'pendiente'" class="mt-1 text-dm-text-muted">
          Guardado. Todavía no le llegó a DataMaq; se reintenta solo.
        </p>
      </li>
    </ol>

    <p v-if="esSuperadmin" class="mt-4 text-dm-text-muted">Se contesta desde Chatwoot.</p>
    <div v-else-if="cerrada" data-test="conversacion-cerrada" class="mt-4">
      <p ref="avisoCierre" tabindex="-1" class="mb-2 outline-none">
        Esta conversación se cerró.
        {{ borrador.trim() ? 'Lo que escribiste no se perdió: lo podés mandar en otra.' : '' }}
      </p>
      <BaseButton data-test="empezar-otra" @click="emit('empezarOtra')"
        >Empezar otra conversación</BaseButton
      >
    </div>
    <ResponderCaso
      v-else-if="conCampo"
      v-model="borrador"
      :resuelto="caso?.estado === 'resuelto'"
      :opciones="opciones"
      :enviar-mensaje="enviarMensaje"
      @enviado="alEnviar"
      @recargar="emit('recargar')"
    />
    <EnlaceWhatsapp v-else />
  </section>
</template>
