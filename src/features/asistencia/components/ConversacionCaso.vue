<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'

import { marcarConversacionLeida, marcarLeido } from '@/core/services/asistencia'
import type {
  Caso,
  Conversacion,
  InicioAsistencia,
  MensajeCaso,
  MotivoAsistencia,
  PedidoMensaje,
} from '@/core/types/asistencia'
import BurbujaMensaje from '@/features/asistencia/components/BurbujaMensaje.vue'
import EnlaceWhatsapp from '@/features/asistencia/components/EnlaceWhatsapp.vue'
import ResponderCaso from '@/features/asistencia/components/ResponderCaso.vue'
import { nombreAutor, partirMomento } from '@/features/asistencia/dominio/asistencia'
import BaseButton from '@/shared/ui/BaseButton.vue'

const props = defineProps<{
  /** `null`: todavía atiende el asistente. */
  caso: Caso | null
  conversacion?: Conversacion | null
  /** Lo que dice el asistente antes del primer mensaje. */
  inicio?: InicioAsistencia | null
  motivo?: MotivoAsistencia | null
  esSuperadmin: boolean
  enviarMensaje: (pedido: PedidoMensaje) => Promise<MensajeCaso[]>
}>()
const borrador = defineModel<string>('borrador', { required: true })
const emit = defineEmits<{ recargar: []; empezarOtra: [] }>()
const hilo = computed(() => props.caso ?? props.conversacion ?? null)

const mensajes = computed(() => hilo.value?.mensajes ?? [])

/** Lo que se dibuja: el saludo o la descripción del pedido y los mensajes, con el día cuando cambia. */
const burbujas = computed(() => {
  const { caso, inicio } = props
  const previos: Pick<MensajeCaso, 'id' | 'autor' | 'texto' | 'creado_en' | 'entrega'>[] = []
  const base = { entrega: 'entregado' }
  if (!hilo.value && inicio)
    previos.push({ ...base, id: 'inicio', autor: 'asistente', texto: inicio.texto, creado_en: '' })
  if (caso && caso.origen !== 'asistente')
    previos.push({
      ...base,
      id: 'descripcion',
      autor: caso.creado_por_mi ? 'yo' : 'otra_persona',
      texto: caso.descripcion,
      creado_en: caso.creado_en,
    })
  let diaAnterior = ''
  let autorAnterior = ''
  return [...previos, ...mensajes.value].map((m) => {
    const { dia, hora } = partirMomento(m.creado_en)
    const cambiaDia = dia !== diaAnterior
    const primera = cambiaDia || m.autor !== autorAnterior
    diaAnterior = dia
    autorAnterior = m.autor
    return { ...m, hora, primera, dia: cambiaDia ? dia : '' }
  })
})

const elementos = new Map<string, HTMLElement>()
const lista = ref<HTMLElement | null>(null)
/** Leyendo el final, lo nuevo aparece solo. Más arriba no se mueve nada: queda el aviso para bajar. */
let alFinal = true
const pendientes = ref<string[]>([])
const aviso = ref('')

function estaAlFinal(): boolean {
  const l = lista.value
  return !l || l.scrollHeight - l.scrollTop - l.clientHeight < 48
}
function bajar(): void {
  if (lista.value) lista.value.scrollTop = lista.value.scrollHeight
  alFinal = true
}
/** Un mensaje más alto que la pantalla se lee desde el principio. */
function irA(id: string): void {
  const elemento = elementos.get(id)
  if (lista.value && elemento) lista.value.scrollTop = elemento.offsetTop - 8
  alFinal = estaAlFinal()
}
function olvidarPendientes(): void {
  if (pendientes.value.length === 0) return
  pendientes.value = []
  aviso.value = ''
}
function alDesplazar(): void {
  alFinal = estaAlFinal()
  if (alFinal) olvidarPendientes()
}
watch(mensajes, async (ahora, antes) => {
  const ids = new Set(ahora.map((m) => m.id))
  const conocidos = new Set(antes.map((m) => m.id))
  const nuevos = ahora.filter((m) => !conocidos.has(m.id))
  const quedan = pendientes.value.filter((id) => ids.has(id))
  if (quedan.length === 0) olvidarPendientes()
  pendientes.value = quedan
  if (nuevos.length === 0) return
  const seguia = alFinal
  const ajenos = nuevos.filter((m) => m.autor !== 'yo' && m.autor !== 'asistente')
  if (!seguia) pendientes.value = [...quedan, ...ajenos.map((m) => m.id)]
  // Se vacía antes: el mismo texto dos veces seguidas no se vuelve a leer.
  if (ajenos.length > 0) aviso.value = ''
  await nextTick()
  if (ajenos.length > 0)
    aviso.value = ajenos.some((m) => m.autor === 'datamaq')
      ? 'DataMaq respondió.'
      : 'Hay un mensaje nuevo.'
  if (seguia) irA(nuevos[0]!.id)
})
function verNuevos(): void {
  const autorDe = (id: string) => mensajes.value.find((m) => m.id === id)?.autor
  const primero = pendientes.value.find((id) => autorDe(id) === 'datamaq') ?? pendientes.value[0]
  olvidarPendientes()
  if (!primero) return
  elementos.get(primero)?.focus({ preventScroll: true })
  irA(primero)
}
// Al abrirse el teclado o crecer el campo queda menos lugar: el final sigue a la vista.
const medidor =
  typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(() => alFinal && bajar())
onMounted(() => {
  if (lista.value) medidor?.observe(lista.value)
  const primeraSinLeer = sinLeer.value[0]
  if (primeraSinLeer && props.caso) irA(primeraSinLeer)
  else if (mensajes.value.length > 0) bajar()
  else alFinal = estaAlFinal()
})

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

/** La del motivo por el que se viene. Solo si el asistente la ofrece: acá no se arma ningún valor. */
const destacada = computed(() =>
  props.caso || props.conversacion || !props.motivo
    ? undefined
    : props.inicio?.opciones.find((o) => o.valor === `motivo:${props.motivo}`),
)
const opciones = computed(() => {
  // Las opciones son del asistente: si atiende una persona no hay nada para elegir.
  if (props.caso || props.conversacion?.atiende === 'persona') return []
  if (!props.conversacion) {
    const menu = props.inicio?.opciones ?? []
    return destacada.value ? [destacada.value, ...menu.filter((o) => o !== destacada.value)] : menu
  }
  const ultimo = mensajes.value.at(-1)
  return ultimo?.autor === 'asistente' ? ultimo.opciones : []
})
async function alEnviar(recibidos: MensajeCaso[], porOpcion: boolean): Promise<void> {
  olvidarPendientes()
  await nextTick()
  // El botón elegido desaparece: el foco pasa a la respuesta.
  const ultimo = recibidos.at(-1)
  if (porOpcion && ultimo) elementos.get(ultimo.id)?.focus({ preventScroll: true })
  if (ultimo) irA(ultimo.id)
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
onBeforeUnmount(() => {
  observador?.disconnect()
  medidor?.disconnect()
})

function registrar(mensaje: { id: string; autor: string }, componente: unknown): void {
  const elemento = (componente as { $el?: unknown } | null)?.$el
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

/** Del lado de quien mira: para el cliente, lo suyo; para DataMaq, lo que contestó DataMaq. */
const esPropia = (autor: string) => autor === (props.esSuperadmin ? 'datamaq' : 'yo')
</script>

<template>
  <section
    ref="seccion"
    aria-labelledby="titulo-conversacion"
    data-test="conversacion"
    class="flex min-h-0 flex-1 flex-col"
  >
    <h2 id="titulo-conversacion" class="sr-only">Conversación</h2>
    <div class="relative flex min-h-0 flex-1 flex-col">
      <!-- Solo se desplaza esto. Los avisos los da la región de abajo. -->
      <div
        ref="lista"
        role="log"
        aria-live="off"
        aria-label="Mensajes"
        tabindex="0"
        data-test="lista-mensajes"
        class="relative min-h-0 flex-1 overflow-y-auto overscroll-contain p-3 outline-none focus-visible:ring-2 focus-visible:ring-dm-primary/50 focus-visible:ring-inset"
        @scroll.passive="alDesplazar"
      >
        <slot name="antes" />
        <ol class="flex flex-col gap-1">
          <template v-for="burbuja in burbujas" :key="burbuja.id">
            <li
              v-if="burbuja.dia"
              class="mt-3 self-center rounded-lg bg-dm-surface-1 px-3 py-1 text-xs text-dm-text-0"
            >
              {{ burbuja.dia }}
            </li>
            <BurbujaMensaje
              :ref="(componente) => registrar(burbuja, componente)"
              tabindex="-1"
              :data-mensaje="burbuja.id"
              :autor="nombreAutor(burbuja.autor, esSuperadmin)"
              :propia="esPropia(burbuja.autor)"
              :primera="burbuja.primera"
              :texto="burbuja.texto"
              :hora="burbuja.hora"
              :pendiente="burbuja.entrega === 'pendiente'"
              :de-datamaq="burbuja.autor === 'datamaq'"
            />
          </template>
        </ol>
        <slot name="despues" />
      </div>
      <!-- La región existe desde el principio: si aparece junto con el texto, algunos lectores no la leen. -->
      <div
        class="absolute bottom-2 left-1/2 flex -translate-x-1/2 items-center gap-x-3 whitespace-nowrap"
        :class="
          pendientes.length > 0
            ? 'rounded-full border border-dm-primary bg-dm-surface-0 px-4 shadow-lg'
            : 'sr-only'
        "
      >
        <p role="status" data-test="aviso-respuesta">{{ aviso }}</p>
        <button
          v-if="pendientes.length > 0"
          type="button"
          data-test="ver-respuesta"
          class="min-h-[48px] cursor-pointer font-semibold underline underline-offset-4"
          @click="verNuevos"
        >
          {{ aviso === 'DataMaq respondió.' ? 'Ver respuesta' : 'Ver mensaje' }}
        </button>
      </div>
    </div>

    <!-- Mientras hay algo que decidir, ocupa el lugar del campo. -->
    <slot v-if="$slots['pie']" name="pie" />
    <p v-else-if="esSuperadmin" class="p-3 text-dm-text-muted">Se contesta desde Chatwoot.</p>
    <div v-else-if="cerrada" data-test="conversacion-cerrada" class="shrink-0 p-3">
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
      :destacada="destacada?.valor"
      :enviar-mensaje="enviarMensaje"
      @enviado="alEnviar"
      @recargar="emit('recargar')"
    />
    <EnlaceWhatsapp v-else class="shrink-0 px-3" />
  </section>
</template>
