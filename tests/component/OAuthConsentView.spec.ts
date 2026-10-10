import { mount } from '@vue/test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import OAuthConsentView from '@/features/oauth/views/OAuthConsentView.vue'

const { obtenerConsentInfoMock, procesarConsentimientoMock } = vi.hoisted(() => ({
  obtenerConsentInfoMock: vi.fn(),
  procesarConsentimientoMock: vi.fn(),
}))

vi.mock('@/core/services/oauth', () => ({
  obtenerConsentInfo: obtenerConsentInfoMock,
  procesarConsentimiento: procesarConsentimientoMock,
}))

let mockRouteQuery: Record<string, string> = {}

vi.mock('vue-router', () => ({
  useRoute: () => ({
    query: mockRouteQuery,
  }),
  useRouter: () => ({
    push: vi.fn(),
  }),
}))

describe('OAuthConsentView', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
    mockRouteQuery = {
      client_id: 'claude-ai',
      redirect_uri: 'https://claude.ai/api/mcp/oauth/callback',
      state: 'state-xyz',
      code_challenge: 'chal-123',
      code_challenge_method: 'S256',
      scope: 'read:telemetria read:analitica',
    }
  })

  it('muestra error si faltan parámetros requeridos de OAuth en la URL', async () => {
    mockRouteQuery = { client_id: 'claude-ai' } // falta redirect_uri y code_challenge

    const wrapper = mount(OAuthConsentView)
    await wrapper.vm.$nextTick()

    expect(wrapper.text()).toContain('Parámetros de autorización incompletos')
    expect(obtenerConsentInfoMock).not.toHaveBeenCalled()
  })

  it('consulta consent-info al montar y renderiza la información de la app y los scopes', async () => {
    obtenerConsentInfoMock.mockResolvedValueOnce({
      client_id: 'claude-ai',
      client_name: 'Claude (Anthropic)',
      client_icon: 'anthropic',
      organizacion_id: 'org-durax',
      planta_activa_id: 'planta-durax',
      planta_activa_nombre: 'Planta Durax',
      scopes: [
        {
          scope: 'read:telemetria',
          descripcion: 'Lectura de telemetría y curvas de potencia',
        },
        {
          scope: 'read:analitica',
          descripcion: 'Diagnóstico de capacitores',
        },
      ],
    })

    const wrapper = mount(OAuthConsentView)
    await wrapper.vm.$nextTick()
    await wrapper.vm.$nextTick()

    expect(obtenerConsentInfoMock).toHaveBeenCalledWith(
      'claude-ai',
      'read:telemetria read:analitica',
    )
    expect(wrapper.text()).toContain('Claude (Anthropic)')
    expect(wrapper.text()).toContain('Planta Durax')
    expect(wrapper.text()).toContain('Lectura de telemetría y curvas de potencia')
    expect(wrapper.text()).toContain('Diagnóstico de capacitores')
  })

  it('al pulsar [Autorizar Conexión] envía aprobado: true y redirige a la URL recibida', async () => {
    obtenerConsentInfoMock.mockResolvedValueOnce({
      client_id: 'claude-ai',
      client_name: 'Claude (Anthropic)',
      client_icon: 'anthropic',
      organizacion_id: 'org-durax',
      planta_activa_id: 'planta-durax',
      planta_activa_nombre: 'Planta Durax',
      scopes: [{ scope: 'read:telemetria', descripcion: 'Lectura telemetría' }],
    })
    procesarConsentimientoMock.mockResolvedValueOnce({
      redirect_url: 'https://claude.ai/api/mcp/oauth/callback?code=code-xyz&state=state-xyz',
    })

    const originalLocation = window.location
    // @ts-expect-error simulación de window.location para pruebas
    delete window.location
    window.location = { href: '' } as unknown as Location

    try {
      const wrapper = mount(OAuthConsentView)
      await wrapper.vm.$nextTick()
      await wrapper.vm.$nextTick()

      const btnAutorizar = wrapper.find('[data-test="btn-autorizar"]')
      expect(btnAutorizar.exists()).toBe(true)
      await btnAutorizar.trigger('click')
      await wrapper.vm.$nextTick()

      expect(procesarConsentimientoMock).toHaveBeenCalledWith({
        client_id: 'claude-ai',
        redirect_uri: 'https://claude.ai/api/mcp/oauth/callback',
        code_challenge: 'chal-123',
        code_challenge_method: 'S256',
        scope: 'read:telemetria read:analitica',
        state: 'state-xyz',
        aprobado: true,
      })
      expect(window.location.href).toBe(
        'https://claude.ai/api/mcp/oauth/callback?code=code-xyz&state=state-xyz',
      )
    } finally {
      window.location = originalLocation
    }
  })

  it('al pulsar [Cancelar] envía aprobado: false y redirige a la URL con error de acceso denegado', async () => {
    obtenerConsentInfoMock.mockResolvedValueOnce({
      client_id: 'claude-ai',
      client_name: 'Claude (Anthropic)',
      client_icon: 'anthropic',
      organizacion_id: 'org-durax',
      planta_activa_id: 'planta-durax',
      planta_activa_nombre: 'Planta Durax',
      scopes: [{ scope: 'read:telemetria', descripcion: 'Lectura telemetría' }],
    })
    procesarConsentimientoMock.mockResolvedValueOnce({
      redirect_url:
        'https://claude.ai/api/mcp/oauth/callback?error=access_denied&error_description=El+usuario+cancelo+la+autorizacion&state=state-xyz',
    })

    const originalLocation = window.location
    // @ts-expect-error simulación de window.location para pruebas
    delete window.location
    window.location = { href: '' } as unknown as Location

    try {
      const wrapper = mount(OAuthConsentView)
      await wrapper.vm.$nextTick()
      await wrapper.vm.$nextTick()

      const btnCancelar = wrapper.find('[data-test="btn-cancelar"]')
      expect(btnCancelar.exists()).toBe(true)
      await btnCancelar.trigger('click')
      await wrapper.vm.$nextTick()

      expect(procesarConsentimientoMock).toHaveBeenCalledWith({
        client_id: 'claude-ai',
        redirect_uri: 'https://claude.ai/api/mcp/oauth/callback',
        code_challenge: 'chal-123',
        code_challenge_method: 'S256',
        scope: 'read:telemetria read:analitica',
        state: 'state-xyz',
        aprobado: false,
      })
      expect(window.location.href).toContain('error=access_denied')
    } finally {
      window.location = originalLocation
    }
  })
})
