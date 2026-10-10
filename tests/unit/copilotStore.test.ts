import { describe, it, expect, beforeEach, vi } from 'vitest'
import { setActivePinia, createPinia } from 'pinia'
import { useCopilotStore } from '@/features/copilot/stores/copilotStore'
import { httpClient } from '@/core/http/client'

vi.mock('@/core/http/client', () => ({
  httpClient: {
    post: vi.fn(),
  },
}))

describe('features/copilot/stores/copilotStore', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
  })

  it('inicializa el historial con mensaje de bienvenida y permiteIaRemota en false', () => {
    const store = useCopilotStore()
    expect(store.mensajes.length).toBeGreaterThan(0)
    expect(store.mensajes[0]?.rol).toBe('asistente')
    expect(store.permiteIaRemota).toBe(false)
    expect(store.ultimoConsentimientoRequerido).toBe(false)
  })

  it('enviarConsulta realiza POST a /api/v1/asistente/preguntar con consentimiento', async () => {
    const store = useCopilotStore()
    store.permiteIaRemota = true

    vi.mocked(httpClient.post).mockResolvedValueOnce({
      data: {
        respuesta: 'El factor de potencia promedio es 0.96.',
        intencion_detectada: 'RESUMEN_TELEMETRIA',
        consentimiento_requerido: false,
        enviado_a_groq: true,
        razon_sin_groq: null,
      },
    })

    await store.enviarConsulta('¿Cómo está el factor de potencia?')

    expect(httpClient.post).toHaveBeenCalledWith(
      '/api/v1/asistente/preguntar',
      expect.objectContaining({
        pregunta: '¿Cómo está el factor de potencia?',
        usuario_consiente_envio_groq: true,
      }),
    )

    expect(store.mensajes.length).toBe(3)
    expect(store.mensajes[1]?.rol).toBe('usuario')
    expect(store.mensajes[1]?.texto).toBe('¿Cómo está el factor de potencia?')
    expect(store.mensajes[2]?.rol).toBe('asistente')
    expect(store.mensajes[2]?.texto).toBe('El factor de potencia promedio es 0.96.')
    expect(store.ultimoConsentimientoRequerido).toBe(false)
  })

  it('enviarConsulta registra cuando se requiere consentimiento para Groq', async () => {
    const store = useCopilotStore()
    store.permiteIaRemota = false

    vi.mocked(httpClient.post).mockResolvedValueOnce({
      data: {
        respuesta: 'Para mayor detalle active el consentimiento de IA remota.',
        intencion_detectada: 'RESUMEN_TELEMETRIA',
        consentimiento_requerido: true,
        enviado_a_groq: false,
        razon_sin_groq: 'sin_consentimiento',
      },
    })

    await store.enviarConsulta('Detalle analítico')

    expect(store.ultimoConsentimientoRequerido).toBe(true)
    expect(store.mensajes[2]?.texto).toContain('consentimiento')
  })

  it('maneja degradación elegante en caso de error HTTP o fallo de conexión', async () => {
    const store = useCopilotStore()
    vi.mocked(httpClient.post).mockRejectedValueOnce(new Error('Network Error'))

    await store.enviarConsulta('¿Estado del medidor?')

    expect(store.mensajes.length).toBe(3)
    expect(store.mensajes[2]?.rol).toBe('asistente')
    expect(store.mensajes[2]?.texto).toContain('No fue posible conectar')
  })

  it('limpiarHistorial reinicia la conversación y estados auxiliares', () => {
    const store = useCopilotStore()
    store.ultimoConsentimientoRequerido = true
    store.limpiarHistorial()
    expect(store.mensajes.length).toBe(1)
    expect(store.ultimoConsentimientoRequerido).toBe(false)
  })

  it('abrirChat y cerrarChat conmutan el estado visible del panel', () => {
    const store = useCopilotStore()
    expect(store.chatAbierto).toBe(false)

    store.abrirChat()
    expect(store.chatAbierto).toBe(true)

    store.cerrarChat()
    expect(store.chatAbierto).toBe(false)
  })
})
