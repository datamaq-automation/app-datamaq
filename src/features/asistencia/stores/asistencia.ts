import { defineStore } from 'pinia'

import { ApiError } from '@/core/http/client'
import {
  contarSinLeer,
  enviarMensaje,
  iniciarConversacion,
  listarCasos,
  obtenerCaso,
  obtenerConversacion,
  obtenerInicio,
  responderConversacion,
} from '@/core/services/asistencia'
import type {
  Caso,
  ContextoConversacion,
  Conversacion,
  InicioAsistencia,
  MensajeCaso,
  PedidoMensaje,
} from '@/core/types/asistencia'

type Hilo = Caso | Conversacion

/** Cuando el asistente la pasó a una persona, la conversación sigue en su caso. */
async function seguir(conversacion: Conversacion): Promise<Hilo> {
  if (conversacion.caso_id === null) return conversacion
  // Si el caso no se puede traer ahora, se ve lo que ya contestó el asistente.
  return obtenerCaso(conversacion.caso_id).catch(() => conversacion)
}
const es404 = (e: unknown): boolean => e instanceof ApiError && e.status === 404
let turnos = 0

/**
 * Chat de asistencia. Vive solo en memoria y la purga de sesión lo vacía: ni la conversación ni el
 * borrador pasan al usuario siguiente.
 */
export const useAsistenciaStore = defineStore('asistencia', {
  state: () => ({
    /** `null`: no hay chat, y la app queda como antes de tenerlo. */
    inicio: null as InicioAsistencia | null,
    inicioPedido: false,
    /** Ya se sabe si hay chat. */
    inicioListo: false,
    abierto: false,
    cargando: false,
    /** Con el asistente, antes de que exista un caso. */
    conversacion: null as Conversacion | null,
    caso: null as Caso | null,
    /** Se eligió dejar la que estaba sin terminar: el próximo mensaje abre otra. */
    nueva: false,
    borrador: '',
    hayRespuestaNueva: false,
    /** Cambia con cada conversación y con cada sesión: lo que vuelve tarde se descarta. */
    turno: ++turnos,
  }),
  getters: {
    atiendePersona: (state): boolean =>
      state.caso !== null || state.conversacion?.atiende === 'persona',
    casoId: (state): string | null => state.caso?.id ?? state.conversacion?.caso_id ?? null,
  },
  actions: {
    /** Si el servidor dice que no hay chat, no se vuelve a preguntar en toda la sesión. */
    async consultarInicio(): Promise<void> {
      if (this.inicioPedido) return
      this.inicioPedido = true
      const turno = this.turno
      try {
        const inicio = await obtenerInicio()
        if (turno !== this.turno || !inicio.disponible) return
        this.inicio = inicio
        this.conversacion = inicio.conversacion
      } catch (e) {
        if (turno === this.turno && !es404(e)) this.inicioPedido = false
      } finally {
        if (turno === this.turno) this.inicioListo = true
      }
    },
    async consultarSinLeer(): Promise<void> {
      const turno = this.turno
      try {
        const casos = await contarSinLeer()
        if (turno === this.turno && !this.abierto) this.hayRespuestaNueva = casos > 0
      } catch {
        // Se vuelve a intentar con el próximo aviso.
      }
    },
    /** La versión del servidor de lo que se está viendo. `null`: no hay nada empezado. */
    async pedir(): Promise<Hilo | null> {
      if (this.casoId !== null) return obtenerCaso(this.casoId)
      if (this.conversacion === null) return (await obtenerInicio()).conversacion
      try {
        return await seguir(await obtenerConversacion(this.conversacion.id))
      } catch (e) {
        // Sin terminar, se cierra sola a las 24 h.
        if (es404(e)) return null
        throw e
      }
    },
    aplicar(hilo: Hilo | null): void {
      const esConversacion = hilo !== null && 'atiende' in hilo
      this.conversacion = esConversacion ? hilo : null
      this.caso = esConversacion ? null : hilo
    },
    /**
     * Vuelve a lo que quedó empezado. Con `conCasos`, primero un caso con respuesta sin leer y, si no
     * hay conversación con el asistente, el último caso propio sin resolver.
     */
    async retomar(conCasos: boolean): Promise<void> {
      const turno = this.turno
      this.nueva = false
      this.cargando = true
      try {
        const casos = conCasos ? await listarCasos() : []
        const conRespuesta = casos.find((c) => c.respuestas_sin_leer > 0)
        let hilo = conRespuesta ? await obtenerCaso(conRespuesta.id) : await this.pedir()
        const propio = casos.find((c) => c.creado_por_mi && c.estado !== 'resuelto')
        if (hilo === null && propio) hilo = await obtenerCaso(propio.id)
        if (turno === this.turno) this.aplicar(hilo)
      } catch {
        // Sin historial se puede escribir igual.
      } finally {
        if (turno === this.turno) this.cargando = false
      }
    },
    /** Vuelve al menú sin tocar el servidor: la anterior se cierra recién con el primer mensaje. */
    consultarNueva(): void {
      this.turno = ++turnos
      this.conversacion = null
      this.nueva = true
    },
    /** Suelta el caso o la conversación cerrada; una sin terminar se retoma. */
    empezarOtra(): void {
      this.turno = ++turnos
      this.cargando = false
      this.caso = null
      if (this.conversacion?.caso_id || !this.conversacion?.puede_escribir) this.conversacion = null
    },
    async enviar(pedido: PedidoMensaje, contexto: ContextoConversacion): Promise<MensajeCaso[]> {
      const turno = this.turno
      let hilo: Hilo
      if (this.casoId !== null) {
        // Las opciones son del asistente: en un caso atiende una persona.
        if (!('texto' in pedido)) throw new Error('Un caso solo recibe texto.')
        hilo = await enviarMensaje(this.casoId, pedido)
      } else if (this.conversacion) {
        hilo = await seguir(await responderConversacion(this.conversacion.id, pedido))
      } else {
        const abierta = await iniciarConversacion({
          ...pedido,
          ...(Object.keys(contexto).length > 0 && { contexto }),
          ...(this.nueva && { nueva: true }),
        })
        if (turno === this.turno) this.nueva = false
        hilo = await seguir(abierta)
      }
      if (turno === this.turno) {
        this.aplicar(hilo)
        // También si el panel se cerró durante el envío: el texto ya enviado no queda como borrador.
        if ('texto' in pedido && this.borrador.trim() === pedido.texto) this.borrador = ''
      }
      return hilo.mensajes
    },
  },
})
