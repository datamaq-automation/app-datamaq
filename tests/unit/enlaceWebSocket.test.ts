import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { contarSocketsActivos, desconectarTodosLosWebSockets } from '@/core/services/websocket'
import { GRACIA_CIERRE_MS, ParticipanteEnlace } from '@/core/services/websocket/enlace'
import { WS_CLOSE_TOKEN_INVALIDO } from '@/shared/config/constants'

class SocketFalso {
  static todos: SocketFalso[] = []
  onopen: (() => void) | null = null
  onclose: ((e: Partial<CloseEvent>) => void) | null = null
  onmessage: ((e: { data: string }) => void) | null = null
  close = vi.fn()
  constructor() {
    SocketFalso.todos.push(this)
  }
}
const socket = (n = 0) => SocketFalso.todos[n]!
const MENSAJE = { topic: 'x', data: {}, received_at: '2025-12-14T18:00:00Z' }

beforeEach(() => {
  SocketFalso.todos = []
  vi.useFakeTimers()
  vi.stubGlobal('WebSocket', SocketFalso)
  vi.spyOn(console, 'warn').mockImplementation(() => {})
  vi.spyOn(console, 'error').mockImplementation(() => {})
})
afterEach(() => {
  desconectarTodosLosWebSockets()
  vi.useRealTimers()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('enlace en vivo compartido', () => {
  it('dos partes usan un solo socket; las dos reciben, y la que llega después sabe el estado', () => {
    const [a, b] = [new ParticipanteEnlace(), new ParticipanteEnlace()]
    const [msjA, msjB, estadoB] = [vi.fn(), vi.fn(), vi.fn()]
    a.conectar(msjA)
    socket().onopen?.()
    b.conectar(msjB, estadoB)
    expect(SocketFalso.todos).toHaveLength(1)
    expect(estadoB).toHaveBeenCalledWith('conectado')
    socket().onmessage?.({ data: JSON.stringify(MENSAJE) })
    expect(msjA).toHaveBeenCalledOnce()
    expect(msjB).toHaveBeenCalledOnce()
    a.desconectar()
    b.desconectar()
  })

  it('si una parte falla, la otra igual recibe', () => {
    const [a, b] = [new ParticipanteEnlace(), new ParticipanteEnlace()]
    const recibe = vi.fn()
    a.conectar(() => {
      throw new Error('x')
    })
    b.conectar(recibe)
    socket().onmessage?.({ data: JSON.stringify(MENSAJE) })
    expect(recibe).toHaveBeenCalledOnce()
    a.desconectar()
    b.desconectar()
  })

  it('soltarlo en una pantalla no lo corta para el resto, ni al pasar a otra', () => {
    const [panel, dashboard] = [new ParticipanteEnlace(), new ParticipanteEnlace()]
    panel.conectar(vi.fn())
    dashboard.conectar(vi.fn())
    dashboard.desconectar()
    vi.advanceTimersByTime(GRACIA_CIERRE_MS * 2)
    expect(socket().close).not.toHaveBeenCalled()
    panel.desconectar()
    vi.advanceTimersByTime(GRACIA_CIERRE_MS - 1)
    panel.conectar(vi.fn())
    vi.advanceTimersByTime(GRACIA_CIERRE_MS * 2)
    expect(socket().close).not.toHaveBeenCalled()
    panel.desconectar()
    vi.advanceTimersByTime(GRACIA_CIERRE_MS)
    expect(socket().close).toHaveBeenCalledOnce()
    expect(contarSocketsActivos()).toBe(0)
  })

  it('cerrar sesión lo corta en el momento; la sesión siguiente abre otro', () => {
    const a = new ParticipanteEnlace()
    a.conectar(vi.fn())
    desconectarTodosLosWebSockets()
    expect(socket().close).toHaveBeenCalledOnce()
    a.desconectar()
    new ParticipanteEnlace().conectar(vi.fn())
    expect(SocketFalso.todos).toHaveLength(2)
  })

  it('después de un token inválido no reintenta, pero se puede volver a abrir', () => {
    const a = new ParticipanteEnlace()
    a.conectar(vi.fn())
    socket().onclose?.({ code: WS_CLOSE_TOKEN_INVALIDO })
    vi.advanceTimersByTime(60_000)
    expect(SocketFalso.todos).toHaveLength(1)
    a.conectar(vi.fn())
    expect(SocketFalso.todos).toHaveLength(2)
    a.desconectar()
  })
})
