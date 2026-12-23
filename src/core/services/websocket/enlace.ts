import {
  WebSocketClient,
  type EscuchadorEstado,
  type EscuchadorMensaje,
} from '@/core/services/websocket/cliente'
import type { MensajeWS, EstadoConexion } from '@/core/types/websocket'
import { logError } from '@/shared/utils/logger'

/** Cambiar de pantalla suelta el enlace y lo vuelve a pedir: con esta espera no se corta en el medio. */
export const GRACIA_CIERRE_MS = 5_000

const participantes = new Set<ParticipanteEnlace>()
let cliente: WebSocketClient | null = null
let estado: EstadoConexion = 'desconectado'
let cierre: ReturnType<typeof setTimeout> | undefined

function repartir(entregar: (participante: ParticipanteEnlace) => void): void {
  for (const participante of [...participantes]) {
    try {
      entregar(participante)
    } catch (err) {
      // Lo que falla en una parte de la app no deja sin avisos a las demás.
      logError('ws:participante_excepcion', { error: err })
    }
  }
}

/**
 * Parte de la app que usa `/ws/live`. Hay un solo enlace para todas: lo abre la primera y se cierra
 * cuando lo suelta la última o al purgar la sesión.
 */
export class ParticipanteEnlace {
  alMensaje: EscuchadorMensaje | null = null
  alEstado: EscuchadorEstado | null = null

  conectar(alMensaje: EscuchadorMensaje, alEstado?: EscuchadorEstado): void {
    this.alMensaje = alMensaje
    this.alEstado = alEstado ?? null
    clearTimeout(cierre)
    participantes.add(this)
    if (cliente?.activo) {
      this.alEstado?.(estado)
      return
    }
    cliente ??= new WebSocketClient()
    cliente.conectar(
      (mensaje: MensajeWS) => repartir((p) => p.alMensaje?.(mensaje)),
      (nuevo) => {
        estado = nuevo
        repartir((p) => p.alEstado?.(nuevo))
      },
    )
  }

  reconectar(): void {
    if (participantes.has(this)) cliente?.reconectar()
  }

  desconectar(): void {
    if (!participantes.delete(this)) return
    this.alEstado?.('desconectado')
    if (participantes.size > 0) return
    clearTimeout(cierre)
    cierre = setTimeout(() => cliente?.desconectar(), GRACIA_CIERRE_MS)
  }
}
