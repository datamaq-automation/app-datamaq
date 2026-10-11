import { mount } from '@vue/test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import OAuthConsentView from '@/features/oauth/views/OAuthConsentView.vue'

const { obtenerConsentInfoMock, procesarConsentimientoMock, mockPush } = vi.hoisted(() => ({
  obtenerConsentInfoMock: vi.fn(),
  procesarConsentimientoMock: vi.fn(),
  mockPush: vi.fn(),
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
    push: mockPush,
  }),
}))

// PKCE (RFC 7636): el code_challenge S256 mide 43 caracteres, igual que exige el backend.
const CHALLENGE_VALIDO = 'E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM'

describe('OAuthConsentView', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
    mockRouteQuery = {
      client_id: 'claude-ai',
      redirect_uri: 'https://claude.ai/api/mcp/oauth/callback',
      state: 'state-xyz',
      code_challenge: CHALLENGE_VALIDO,
      code_challenge_method: 'S256',
      scope: 'read:telemetria read:analitica',
    }
  })

  it('muestra mensaje de ayuda y botón de retorno si faltan parámetros requeridos de OAuth en la URL', async () => {
    mockRouteQuery = { client_id: 'claude-ai' } // falta redirect_uri y code_challenge

    const wrapper = mount(OAuthConsentView)
    await wrapper.vm.$nextTick()

    expect(wrapper.find('[data-test="mensaje-ayuda-oauth"]').exists()).toBe(true)
    expect(wrapper.text()).toContain(
      'Esta pantalla permite vincular aplicaciones externas y conectores MCP a tu cuenta de DataMaq',
    )
    expect(obtenerConsentInfoMock).not.toHaveBeenCalled()

    const btnVolver = wrapper.find('[data-test="btn-volver-panel"]')
    expect(btnVolver.exists()).toBe(true)
    await btnVolver.trigger('click')
    expect(mockPush).toHaveBeenCalledWith('/')
  })

  it('asigna client_id="claude-ai" por defecto si client_id no viene pero redirect_uri es de claude', async () => {
    mockRouteQuery = {
      redirect_uri: 'https://claude.ai/api/mcp/oauth/callback',
      code_challenge: CHALLENGE_VALIDO,
    }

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
          descripcion: 'Lectura de telemetría',
        },
      ],
    })

    const wrapper = mount(OAuthConsentView)
    await wrapper.vm.$nextTick()
    await wrapper.vm.$nextTick()

    expect(obtenerConsentInfoMock).toHaveBeenCalledWith('claude-ai', 'read:telemetria')
    expect(wrapper.text()).toContain('Claude (Anthropic)')
    expect(wrapper.find('[data-test="aviso-seguridad"]').text()).toContain(
      'DataMaq nunca comparte tus contraseñas con aplicaciones externas',
    )
  })

  it('consulta consent-info al montar y renderiza la información de la app, branding y scopes', async () => {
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
    expect(wrapper.find('[data-test="cabecera-branding"]').exists()).toBe(true)
    expect(wrapper.find('[data-test="aviso-seguridad"]').text()).toContain(
      'DataMaq nunca comparte tus contraseñas con aplicaciones externas. Puedes revocar este permiso en cualquier momento desde tu perfil.',
    )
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
        code_challenge: CHALLENGE_VALIDO,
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
        code_challenge: CHALLENGE_VALIDO,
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

  it('no envía el consentimiento si code_challenge no tiene 43 caracteres y muestra el motivo', async () => {
    mockRouteQuery = { ...mockRouteQuery, code_challenge: 'chal-123' }
    obtenerConsentInfoMock.mockResolvedValueOnce({
      client_id: 'claude-ai',
      client_name: 'Claude (Anthropic)',
      client_icon: 'anthropic',
      organizacion_id: 'org-durax',
      planta_activa_id: 'planta-durax',
      planta_activa_nombre: 'Planta Durax',
      scopes: [{ scope: 'read:telemetria', descripcion: 'Lectura telemetría' }],
    })

    const wrapper = mount(OAuthConsentView)
    await wrapper.vm.$nextTick()
    await wrapper.vm.$nextTick()

    await wrapper.find('[data-test="btn-autorizar"]').trigger('click')
    await wrapper.vm.$nextTick()

    expect(procesarConsentimientoMock).not.toHaveBeenCalled()
    expect(wrapper.text()).toContain('código PKCE')
  })

  it('no envía el consentimiento si state supera 4096 caracteres y nombra el campo', async () => {
    mockRouteQuery = { ...mockRouteQuery, state: 'x'.repeat(4097) }
    obtenerConsentInfoMock.mockResolvedValueOnce({
      client_id: 'claude-ai',
      client_name: 'Claude (Anthropic)',
      client_icon: 'anthropic',
      organizacion_id: 'org-durax',
      planta_activa_id: 'planta-durax',
      planta_activa_nombre: 'Planta Durax',
      scopes: [{ scope: 'read:telemetria', descripcion: 'Lectura telemetría' }],
    })

    const wrapper = mount(OAuthConsentView)
    await wrapper.vm.$nextTick()
    await wrapper.vm.$nextTick()

    await wrapper.find('[data-test="btn-autorizar"]').trigger('click')
    await wrapper.vm.$nextTick()

    expect(procesarConsentimientoMock).not.toHaveBeenCalled()
    expect(wrapper.text()).toContain('state supera el largo permitido')
    expect(wrapper.text()).toContain('Volvé a iniciar la conexión desde tu conector o aplicación.')
  })

  it('envía el consentimiento con éxito si state es extenso (>1000 caracteres como Google MCP)', async () => {
    const stateExtenso = 'g'.repeat(1168)
    mockRouteQuery = { ...mockRouteQuery, state: stateExtenso }
    obtenerConsentInfoMock.mockResolvedValueOnce({
      client_id: 'google-mcp',
      client_name: 'Google MCP Client',
      client_icon: null,
      organizacion_id: 'org-durax',
      planta_activa_id: 'planta-durax',
      planta_activa_nombre: 'Planta Durax',
      scopes: [{ scope: 'read:telemetria', descripcion: 'Lectura telemetría' }],
    })
    procesarConsentimientoMock.mockResolvedValueOnce({
      redirect_url: `https://oauth.google.com/callback?code=code-123&state=${stateExtenso}`,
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
      await btnAutorizar.trigger('click')
      await wrapper.vm.$nextTick()

      expect(procesarConsentimientoMock).toHaveBeenCalledWith(
        expect.objectContaining({
          state: stateExtenso,
          aprobado: true,
        }),
      )
      expect(window.location.href).toBe(
        `https://oauth.google.com/callback?code=code-123&state=${stateExtenso}`,
      )
    } finally {
      window.location = originalLocation
    }
  })

  it('no envía el consentimiento si code_challenge_method no es S256', async () => {
    mockRouteQuery = { ...mockRouteQuery, code_challenge_method: 'plain' }
    obtenerConsentInfoMock.mockResolvedValueOnce({
      client_id: 'claude-ai',
      client_name: 'Claude (Anthropic)',
      client_icon: 'anthropic',
      organizacion_id: 'org-durax',
      planta_activa_id: 'planta-durax',
      planta_activa_nombre: 'Planta Durax',
      scopes: [{ scope: 'read:telemetria', descripcion: 'Lectura telemetría' }],
    })

    const wrapper = mount(OAuthConsentView)
    await wrapper.vm.$nextTick()
    await wrapper.vm.$nextTick()

    await wrapper.find('[data-test="btn-autorizar"]').trigger('click')
    await wrapper.vm.$nextTick()

    expect(procesarConsentimientoMock).not.toHaveBeenCalled()
    expect(wrapper.text()).toContain('S256')
  })
})
