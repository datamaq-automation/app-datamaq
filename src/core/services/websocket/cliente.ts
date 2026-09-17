import { MensajeWSSchema } from '@/core/schemas/websocket'
import type { MensajeWS } from '@/core/types/websocket'
import {
  RECONNECT_BASE_MS,
  RECONNECT_MAX_MS,
  WS_CLOSE_TOKEN_INVALIDO,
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

export class WebSocketClient {
  private socket: WebSocket | null = null
  private reintentos = 0
  private cerradoManualmente = false
  private temporizadorReconexion: ReturnType<typeof setTimeout> | null = null
  private readonly url: string
  private escuchadorMensaje: EscuchadorMensaje | null = null
  private escuchadorEstado: EscuchadorEstado | null = null

  constructor(url: string = WS_URL) {
    this.url = resolverUrlWebSocket(url)
  }

  conectar(onMensaje: EscuchadorMensaje, onEstado?: EscuchadorEstado): void {
    this.escuchadorMensaje = onMensaje
    this.escuchadorEstado = onEstado ?? null
    this.cerradoManualmente = false
    this.abrir()
  }

  private abrir(): void {
    this.escuchadorEstado?.('conectando')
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
      this.reintentos = 0
      logDebug('ws:conectado', { url: this.url })
      this.escuchadorEstado?.('conectado')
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
      this.escuchadorEstado?.('desconectado')
      this.socket = null
      if (evento.code === WS_CLOSE_TOKEN_INVALIDO) {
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
          console.error('[DATAMAQ-DEBUG] WS JSON inválido:', err, datos)
          logError('ws:json_invalido', { error: err, datos })
          return
        }
      }

      // Log de diagnóstico crudo
      console.log('[DATAMAQ-DEBUG] WS Mensaje recibido:', crudo)

      const resultado = MensajeWSSchema.safeParse(crudo)
      if (resultado.success) {
        console.log('[DATAMAQ-DEBUG] WS Mensaje parseado OK:', resultado.data)
        this.escuchadorMensaje?.(resultado.data)
      } else {
        console.warn('[DATAMAQ-DEBUG] WS Fallo de Schema Zod:', {
          issues: resultado.error.issues,
          crudo,
        })
        logWarn('ws:mensaje_schema_invalido', {
          issues: resultado.error.issues,
          crudo,
        })
      }
    } catch (err) {
      console.error('[DATAMAQ-DEBUG] WS Excepción en procesar:', err)
      logError('ws:procesar_excepcion', { error: err })
    }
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
    this.cerradoManualmente = true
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
