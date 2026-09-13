import { describe, it, expect, beforeEach } from 'vitest'
import { setActivePinia, createPinia } from 'pinia'
import { useCopilotStore } from '@/features/copilot/stores/copilotStore'

describe('features/copilot/stores/copilotStore', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
  })

  it('inicializa el historial de chat vacío con mensaje de bienvenida', () => {
    const store = useCopilotStore()
    expect(store.mensajes.length).toBeGreaterThan(0)
    expect(store.mensajes[0]?.rol).toBe('asistente')
  })

  it('agregarMensajeUsuario añade la consulta y simula respuesta de diagnóstico', async () => {
    const store = useCopilotStore()
    await store.enviarConsulta('¿Cómo está el factor de potencia actual?', 'dev-1')

    expect(store.mensajes.length).toBe(3)
    expect(store.mensajes[1]?.rol).toBe('usuario')
    expect(store.mensajes[1]?.texto).toContain('factor de potencia')
    expect(store.mensajes[2]?.rol).toBe('asistente')
  })

  it('limpiarHistorial reinicia la conversación', () => {
    const store = useCopilotStore()
    store.limpiarHistorial()
    expect(store.mensajes.length).toBe(1)
  })

  it('alternarChat conmuta el estado visible del panel', () => {
    const store = useCopilotStore()
    expect(store.chatAbierto).toBe(false)

    store.abrirChat()
    expect(store.chatAbierto).toBe(true)

    store.cerrarChat()
    expect(store.chatAbierto).toBe(false)
  })
})
