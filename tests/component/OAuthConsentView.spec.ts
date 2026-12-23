import { flushPromises, mount } from '@vue/test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import OAuthConsentView from '@/features/oauth/views/OAuthConsentView.vue'
import {
  ALCANCE_PERMISO_MCP,
  TEXTO_ACEPTACION_CLIENTE,
  TEXTO_ACEPTACION_SUPERADMIN,
} from '@/core/constants/aceptacionMcp'
import * as logger from '@/shared/utils/logger'

const { obtenerConsentInfoMock, procesarConsentimientoMock, mockPush, obtenerUsuarioActualMock } =
  vi.hoisted(() => ({
    obtenerConsentInfoMock: vi.fn(),
    procesarConsentimientoMock: vi.fn(),
    mockPush: vi.fn(),
    obtenerUsuarioActualMock: vi.fn(),
  }))

vi.mock('@/core/services/oauth', () => ({
  obtenerConsentInfo: obtenerConsentInfoMock,
  procesarConsentimiento: procesarConsentimientoMock,
}))

vi.mock('@/core/services/auth', () => ({
  obtenerUsuarioActual: obtenerUsuarioActualMock,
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
  it('con rol retirado dispara auth:rol-retirado para cerrar la sesión', async () => {
    obtenerUsuarioActualMock.mockResolvedValue({
      usuario: 'cuenta_vieja',
      rol: null,
      rolRetirado: true,
    })
    const dispatchSpy = vi.spyOn(window, 'dispatchEvent')
    mount(OAuthConsentView)
    await flushPromises()
    expect(dispatchSpy).toHaveBeenCalledWith(expect.objectContaining({ type: 'auth:rol-retirado' }))
    dispatchSpy.mockRestore()
  })

  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
    obtenerUsuarioActualMock.mockResolvedValue({ usuario: 'planta-beta', rol: 'operador' })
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
      organizacion_id: 'org-beta',
      planta_activa_id: 'planta-beta',
      planta_activa_nombre: 'Planta Beta',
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
      organizacion_id: 'org-beta',
      planta_activa_id: 'planta-beta',
      planta_activa_nombre: 'Planta Beta',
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
    expect(wrapper.text()).toContain('Planta Beta')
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
      organizacion_id: 'org-beta',
      planta_activa_id: 'planta-beta',
      planta_activa_nombre: 'Planta Beta',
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
      organizacion_id: 'org-beta',
      planta_activa_id: 'planta-beta',
      planta_activa_nombre: 'Planta Beta',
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
      organizacion_id: 'org-beta',
      planta_activa_id: 'planta-beta',
      planta_activa_nombre: 'Planta Beta',
      scopes: [{ scope: 'read:telemetria', descripcion: 'Lectura telemetría' }],
    })

    const wrapper = mount(OAuthConsentView)
    await wrapper.vm.$nextTick()
    await wrapper.vm.$nextTick()

    await wrapper.find('[data-test="btn-autorizar"]').trigger('click')
    await wrapper.vm.$nextTick()

    expect(procesarConsentimientoMock).not.toHaveBeenCalled()
    expect(wrapper.text()).toContain('código de verificación')
  })

  it('no envía el consentimiento si state supera 4096 caracteres y nombra el campo', async () => {
    mockRouteQuery = { ...mockRouteQuery, state: 'x'.repeat(4097) }
    obtenerConsentInfoMock.mockResolvedValueOnce({
      client_id: 'claude-ai',
      client_name: 'Claude (Anthropic)',
      client_icon: 'anthropic',
      organizacion_id: 'org-beta',
      planta_activa_id: 'planta-beta',
      planta_activa_nombre: 'Planta Beta',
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
      organizacion_id: 'org-beta',
      planta_activa_id: 'planta-beta',
      planta_activa_nombre: 'Planta Beta',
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
      organizacion_id: 'org-beta',
      planta_activa_id: 'planta-beta',
      planta_activa_nombre: 'Planta Beta',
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

  describe('texto de aceptación de datos según rol (#52, T9)', () => {
    const CONSENT_INFO = {
      client_id: 'claude-ai',
      client_name: 'Claude (Anthropic)',
      client_icon: 'anthropic',
      organizacion_id: 'org-beta',
      planta_activa_id: 'planta-beta',
      planta_activa_nombre: 'Planta Beta',
      scopes: [{ scope: 'read:telemetria', descripcion: 'Lectura telemetría' }],
    }

    it('el cliente ve el texto del cliente junto al botón Autorizar Conexión', async () => {
      obtenerUsuarioActualMock.mockResolvedValueOnce({ usuario: 'planta-beta', rol: 'operador' })
      obtenerConsentInfoMock.mockResolvedValueOnce(CONSENT_INFO)

      const wrapper = mount(OAuthConsentView)
      await flushPromises()

      const bloque = wrapper.find('[data-test="aceptacion-datos-mcp"]')
      expect(bloque.exists()).toBe(true)
      expect(wrapper.find('[data-test="texto-aceptacion-consent"]').text()).toBe(
        TEXTO_ACEPTACION_CLIENTE,
      )
      expect(wrapper.find('[data-test="alcance-permiso-consent"]').text()).toBe(ALCANCE_PERMISO_MCP)
      expect(wrapper.text()).not.toContain('todas las organizaciones')
    })

    it('el superadmin ve su texto, que dice que recibe datos de todas las organizaciones', async () => {
      obtenerUsuarioActualMock.mockResolvedValueOnce({ usuario: 'agustin', rol: 'superadmin' })
      obtenerConsentInfoMock.mockResolvedValueOnce(CONSENT_INFO)

      const wrapper = mount(OAuthConsentView)
      await flushPromises()

      expect(wrapper.find('[data-test="texto-aceptacion-consent"]').text()).toBe(
        TEXTO_ACEPTACION_SUPERADMIN,
      )
      expect(wrapper.text()).toContain('todas las organizaciones')
    })

    it('si no hay rol disponible muestra el texto del cliente', async () => {
      obtenerUsuarioActualMock.mockRejectedValueOnce(new Error('sin sesión'))
      obtenerConsentInfoMock.mockResolvedValueOnce(CONSENT_INFO)

      const wrapper = mount(OAuthConsentView)
      await flushPromises()

      expect(wrapper.find('[data-test="texto-aceptacion-consent"]').text()).toBe(
        TEXTO_ACEPTACION_CLIENTE,
      )
    })

    it('ningún texto de aceptación afirma corte inmediato ni inscripción ante la AAIP', async () => {
      obtenerUsuarioActualMock.mockResolvedValueOnce({ usuario: 'agustin', rol: 'superadmin' })
      obtenerConsentInfoMock.mockResolvedValueOnce(CONSENT_INFO)

      const wrapper = mount(OAuthConsentView)
      await flushPromises()

      const texto = wrapper.find('[data-test="aceptacion-datos-mcp"]').text()
      expect(texto).not.toMatch(/corte inmediato/i)
      expect(texto).not.toMatch(/AAIP/)
    })
  })

  describe('validación de redirect_url antes de navegar (#139)', () => {
    const CONSENT_INFO = {
      client_id: 'claude-ai',
      client_name: 'Claude (Anthropic)',
      client_icon: 'anthropic',
      organizacion_id: 'org-beta',
      planta_activa_id: 'planta-beta',
      planta_activa_nombre: 'Planta Beta',
      scopes: [{ scope: 'read:telemetria', descripcion: 'Lectura telemetría' }],
    }

    function simularLocation(): () => void {
      const originalLocation = window.location
      // @ts-expect-error simulación de window.location para pruebas
      delete window.location
      window.location = { href: '' } as unknown as Location
      return () => {
        window.location = originalLocation
      }
    }

    async function montarConConsentInfo() {
      obtenerConsentInfoMock.mockResolvedValueOnce(CONSENT_INFO)
      const wrapper = mount(OAuthConsentView)
      await wrapper.vm.$nextTick()
      await wrapper.vm.$nextTick()
      return wrapper
    }

    it.each([
      'javascript:alert(document.cookie)',
      'data:text/html,<script>alert(1)</script>',
      'vbscript:msgbox("x")',
    ])(
      'al autorizar, no navega si redirect_url es %s y muestra error sin repetir la URL',
      async (url) => {
        procesarConsentimientoMock.mockResolvedValueOnce({ redirect_url: url })
        const restaurar = simularLocation()
        try {
          const wrapper = await montarConConsentInfo()
          await wrapper.find('[data-test="btn-autorizar"]').trigger('click')
          await flushPromises()

          expect(window.location.href).toBe('')
          expect(wrapper.text()).toContain('No se completó la autorización')
          expect(wrapper.text()).not.toContain(url)
          expect(wrapper.text()).not.toContain('alert(')
        } finally {
          restaurar()
        }
      },
    )

    it('al autorizar, navega a https:', async () => {
      const destino = 'https://claude.ai/api/mcp/oauth/callback?code=code-xyz&state=state-xyz'
      procesarConsentimientoMock.mockResolvedValueOnce({ redirect_url: destino })
      const restaurar = simularLocation()
      try {
        const wrapper = await montarConConsentInfo()
        await wrapper.find('[data-test="btn-autorizar"]').trigger('click')
        await flushPromises()

        expect(window.location.href).toBe(destino)
      } finally {
        restaurar()
      }
    })

    it('al autorizar, navega a http://localhost', async () => {
      const destino = 'http://localhost:5173/callback?code=code-xyz'
      procesarConsentimientoMock.mockResolvedValueOnce({ redirect_url: destino })
      const restaurar = simularLocation()
      try {
        const wrapper = await montarConConsentInfo()
        await wrapper.find('[data-test="btn-autorizar"]').trigger('click')
        await flushPromises()

        expect(window.location.href).toBe(destino)
      } finally {
        restaurar()
      }
    })

    it('al cancelar, no navega al fallback si redirect_uri es javascript:', async () => {
      mockRouteQuery = {
        ...mockRouteQuery,
        redirect_uri: 'javascript:alert(1)//',
      }
      procesarConsentimientoMock.mockRejectedValueOnce(new Error('red caída'))
      const restaurar = simularLocation()
      try {
        const wrapper = await montarConConsentInfo()
        await wrapper.find('[data-test="btn-cancelar"]').trigger('click')
        await flushPromises()

        expect(window.location.href).toBe('')
        expect(wrapper.text()).toContain('No se completó la autorización')
        expect(wrapper.text()).not.toContain('alert(1)')
      } finally {
        restaurar()
      }
    })

    it('al cancelar, no navega si la respuesta trae redirect_url con data:', async () => {
      procesarConsentimientoMock.mockResolvedValueOnce({
        redirect_url: 'data:text/html,<script>alert(1)</script>',
      })
      const restaurar = simularLocation()
      try {
        const wrapper = await montarConConsentInfo()
        await wrapper.find('[data-test="btn-cancelar"]').trigger('click')
        await flushPromises()

        expect(window.location.href).toBe('')
        expect(wrapper.text()).not.toContain('<script>')
      } finally {
        restaurar()
      }
    })
  })

  describe('planta asociada sin nombre (#54, T11)', () => {
    it('muestra "Sin planta asignada" cuando planta_activa_nombre llega null, y nunca "Planta Principal"', async () => {
      obtenerConsentInfoMock.mockResolvedValueOnce({
        client_id: 'claude-ai',
        client_name: 'Claude (Anthropic)',
        client_icon: 'anthropic',
        organizacion_id: 'org-beta',
        planta_activa_id: null,
        planta_activa_nombre: null,
        scopes: [{ scope: 'read:telemetria', descripcion: 'Lectura telemetría' }],
      })

      const wrapper = mount(OAuthConsentView)
      await flushPromises()

      expect(wrapper.find('[data-test="sin-planta"]').text()).toBe('Sin planta asignada')
      expect(wrapper.text()).not.toContain('Planta Principal')
      expect(wrapper.text()).not.toContain('solo tendrá visibilidad')
    })

    it('muestra "Sin planta asignada" cuando el campo viene ausente en la respuesta', async () => {
      obtenerConsentInfoMock.mockResolvedValueOnce({
        client_id: 'claude-ai',
        client_name: 'Claude (Anthropic)',
        client_icon: 'anthropic',
        organizacion_id: 'org-beta',
        scopes: [{ scope: 'read:telemetria', descripcion: 'Lectura telemetría' }],
      })

      const wrapper = mount(OAuthConsentView)
      await flushPromises()

      expect(wrapper.find('[data-test="sin-planta"]').exists()).toBe(true)
      expect(wrapper.text()).not.toContain('Planta Principal')
    })

    it('muestra la leyenda de solo lectura y bonificación 100% de telemetría e IA (#192)', async () => {
      const wrapper = mount(OAuthConsentView)
      await flushPromises()

      const aviso = wrapper.find('[data-test="aviso-solo-lectura-bonificada"]')
      expect(aviso.exists()).toBe(true)
      expect(aviso.text()).toContain(
        'Telemetría e IA 100% bonificadas de cortesía con tu servicio DataMaq',
      )
      expect(aviso.text()).toContain('Conexión Segura de Solo Lectura')
    })

    it('registra logWarn sin exponer la URI si redirect_uri es inválida y si falla cargarRolSesion', async () => {
      const spyWarn = vi.spyOn(logger, 'logWarn').mockImplementation(() => {})
      obtenerUsuarioActualMock.mockRejectedValueOnce(new Error('Fallo red usuario'))
      mockRouteQuery = {
        ...mockRouteQuery,
        client_id: '',
        redirect_uri: 'uri-malformada-claude.ai-secreto-999',
      }

      const wrapper = mount(OAuthConsentView)
      await flushPromises()

      expect(spyWarn).toHaveBeenCalledWith(
        'oauth:consent:redirect_uri_invalida',
        expect.objectContaining({ error: expect.any(String) }),
      )
      expect(spyWarn).toHaveBeenCalledWith(
        'oauth:consent:error_cargar_rol_sesion',
        expect.objectContaining({ error: 'Fallo red usuario' }),
      )
      expect(JSON.stringify(spyWarn.mock.calls)).not.toContain('secreto-999')
      expect(wrapper.text()).toContain(TEXTO_ACEPTACION_CLIENTE)
      spyWarn.mockRestore()
    })
  })
})
