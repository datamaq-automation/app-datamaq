import { MensajeWSSchema } from '@/core/schemas/websocket'
import type { MensajeWS } from '@/core/types/websocket'
import {
  RECONNECT_BASE_MS,
  RECONNECT_MAX_MS,
  WS_CLOSE_TOKEN_INVALIDO,
  WS_ENLACE_ESTABLE_MS,
  WS_URL,
} from '@/shared/config/constants'
import { logDebug, logError, logWarn } from '@/shared/utils/logger'

export function resolverUrlWebSocket(url: string = WS_URL): string {
  if (url.startsWith('ws://') || url.startsWith('wss://')) {
    return url
  }
  if (typeof window !== 'undefined' && window.location) {
    const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:'
    const host = window.location.host
    const path = url.startsWith('/') ? url : `/${url}`
    return `${proto}//${host}${path}`
  }
  return url
}

export type EscuchadorMensaje = (mensaje: MensajeWS) => void
export type EscuchadorEstado = (estado: import('@/core/types/websocket').EstadoConexion) => void

const socketsActivos = new Set<WebSocketClient>()

/**
 * Desconecta todas las instancias de WebSocketClient activas (ISO 27001 A.5.15 y A.8.11 / Issue #74).
 */
export function desconectarTodosLosWebSockets(): void {
  for (const cliente of [...socketsActivos]) {
    cliente.desconectar()
  }
  socketsActivos.clear()
}

/** Devuelve la cantidad de clientes WebSocket actualmente activos (utilizado en tests). */
export function contarSocketsActivos(): number {
  return socketsActivos.size
}

export class WebSocketClient {
  private socket: WebSocket | null = null
  private reintentos = 0
  private cerradoManualmente = false
  private temporizadorReconexion: ReturnType<typeof setTimeout> | null = null
  private temporizadorEstable: ReturnType<typeof setTimeout> | null = null
  private readonly url: string
  private escuchadorMensaje: EscuchadorMensaje | null = null
  private escuchadorEstado: EscuchadorEstado | null = null

  constructor(url: string = WS_URL) {
    this.url = resolverUrlWebSocket(url)
  }

  /** Conectado o reintentando. */
  get activo(): boolean {
    return socketsActivos.has(this)
  }

  conectar(onMensaje: EscuchadorMensaje, onEstado?: EscuchadorEstado): void {
    socketsActivos.add(this)
    this.escuchadorMensaje = onMensaje
    this.escuchadorEstado = onEstado ?? null
    this.cerradoManualmente = false
    this.abrir()
  }

  private abrir(): void {
    // Los reintentos automáticos no se anuncian: con el servidor cortando cada intento, el aviso
    // alternaría entre estados sin que el operador pueda hacer nada.
    if (this.reintentos === 0) this.escuchadorEstado?.('conectando')
    logDebug('ws:conectando', { url: this.url })
    try {
      this.socket = new WebSocket(this.url)
    } catch (err) {
      logError('ws:error_abrir_socket', { error: err, url: this.url })
      this.escuchadorEstado?.('desconectado')
      this.programarReconexion()
      return
    }
    this.socket.onopen = () => {
      logDebug('ws:conectado', { url: this.url })
      if (this.reintentos === 0) this.escuchadorEstado?.('conectado')
      // Abrir no prueba que el enlace sirva: el servidor puede aceptar y cortar (p. ej. 1008).
      this.temporizadorEstable = setTimeout(() => this.confirmarEnlace(), WS_ENLACE_ESTABLE_MS)
    }
    this.socket.onerror = (evento: Event) => {
      logError('ws:error', { url: this.url, error: evento })
    }
    this.socket.onmessage = (evento: MessageEvent) => {
      this.procesar(evento.data)
    }
    this.socket.onclose = (evento: CloseEvent) => {
      logWarn('ws:desconectado', {
        url: this.url,
        code: evento.code,
        reason: evento.reason,
        wasClean: evento.wasClean,
      })
      this.cancelarConfirmacion()
      this.escuchadorEstado?.('desconectado')
      this.socket = null
      if (evento.code === WS_CLOSE_TOKEN_INVALIDO) {
        socketsActivos.delete(this)
        window.dispatchEvent(new CustomEvent('auth:unauthorized'))
        return
      }
      if (!this.cerradoManualmente) this.programarReconexion()
    }
  }

  private procesar(datos: unknown): void {
    try {
      let crudo: unknown = datos
      if (typeof datos === 'string') {
        try {
          crudo = JSON.parse(datos)
        } catch (err) {
          logError('ws:json_invalido', { error: err, datos })
          return
        }
      }

      const resultado = MensajeWSSchema.safeParse(crudo)
      if (resultado.success) {
        this.confirmarEnlace()
        this.escuchadorMensaje?.(resultado.data)
      } else {
        logWarn('ws:mensaje_schema_invalido', {
          issues: resultado.error.issues,
          crudo,
        })
      }
    } catch (err) {
      logError('ws:procesar_excepcion', { error: err })
    }
  }

  /** El enlace se sostuvo o trajo datos: recién ahí se reinicia la espera entre reintentos. */
  private confirmarEnlace(): void {
    this.cancelarConfirmacion()
    if (this.reintentos === 0) return
    this.reintentos = 0
    this.escuchadorEstado?.('conectado')
  }

  private cancelarConfirmacion(): void {
    if (this.temporizadorEstable === null) return
    clearTimeout(this.temporizadorEstable)
    this.temporizadorEstable = null
  }

  private programarReconexion(): void {
    if (this.temporizadorReconexion !== null) return
    const demora = Math.min(RECONNECT_BASE_MS * 2 ** this.reintentos, RECONNECT_MAX_MS)
    this.reintentos += 1
    logDebug('ws:programando_reconexion', { intento: this.reintentos, demoraMs: demora })
    this.temporizadorReconexion = setTimeout(() => {
      this.temporizadorReconexion = null
      if (!this.cerradoManualmente) this.abrir()
    }, demora)
  }

  reconectar(): void {
    this.cancelarConfirmacion()
    if (this.temporizadorReconexion !== null) {
      clearTimeout(this.temporizadorReconexion)
      this.temporizadorReconexion = null
    }
    if (this.socket) {
      this.socket.onclose = null
      this.socket.close()
      this.socket = null
    }
    this.cerradoManualmente = false
    this.reintentos = 0
    this.abrir()
  }

  desconectar(): void {
    socketsActivos.delete(this)
    this.cerradoManualmente = true
    this.cancelarConfirmacion()
    if (this.temporizadorReconexion !== null) {
      clearTimeout(this.temporizadorReconexion)
      this.temporizadorReconexion = null
    }
    if (this.socket) {
      this.socket.onclose = null
      this.socket.close()
      this.socket = null
    }
    this.escuchadorEstado?.('desconectado')
  }
}
