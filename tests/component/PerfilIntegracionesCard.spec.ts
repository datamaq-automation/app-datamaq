import { flushPromises, mount } from '@vue/test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import PerfilIntegracionesCard from '@/features/perfil/components/PerfilIntegracionesCard.vue'

const {
  obtenerMcpTokenMock,
  regenerarMcpTokenMock,
  obtenerAplicacionesConectadasMock,
  revocarAplicacionConectadaMock,
} = vi.hoisted(() => ({
  obtenerMcpTokenMock: vi.fn(),
  regenerarMcpTokenMock: vi.fn(),
  obtenerAplicacionesConectadasMock: vi.fn(),
  revocarAplicacionConectadaMock: vi.fn(),
}))

vi.mock('@/core/services/integracionesService', () => ({
  obtenerMcpToken: obtenerMcpTokenMock,
  regenerarMcpToken: regenerarMcpTokenMock,
  obtenerAplicacionesConectadas: obtenerAplicacionesConectadasMock,
  revocarAplicacionConectada: revocarAplicacionConectadaMock,
}))

describe('PerfilIntegracionesCard', () => {
  const mockMcpData = {
    token: 'dmq_live_eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.example_payload',
    expira_en: '2027-10-10T23:59:59Z',
    dias_restantes: 365,
    api_url: 'https://api.datamaq.com.ar',
    organizacion_nombre: 'Planta Durax',
    config_claude_desktop: {
      mcpServers: {
        datamaq: {
          command: 'python',
          args: ['-m', 'tools.mcp.server'],
          env: {
            DATAMAQ_API_URL: 'https://api.datamaq.com.ar',
            DATAMAQ_AUTH_TOKEN: 'dmq_live_eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.example_payload',
          },
        },
      },
    },
  }

  const mockAppsData = [
    {
      client_id: 'claude-ai',
      nombre: 'Claude (Anthropic)',
      icono: 'anthropic',
      conectado_en: '2026-10-10T20:28:00Z',
      scopes: ['read:telemetria', 'read:analitica'],
    },
  ]

  let writeTextMock: ReturnType<typeof vi.fn>

  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()

    writeTextMock = vi.fn().mockResolvedValue(undefined)
    Object.assign(navigator, {
      clipboard: {
        writeText: writeTextMock,
      },
    })

    obtenerMcpTokenMock.mockResolvedValue(mockMcpData)
    obtenerAplicacionesConectadasMock.mockResolvedValue(mockAppsData)
  })

  it('renderiza estado inicial con DTOs de token y aplicaciones', async () => {
    const wrapper = mount(PerfilIntegracionesCard)
    await flushPromises()

    expect(obtenerMcpTokenMock).toHaveBeenCalled()
    expect(obtenerAplicacionesConectadasMock).toHaveBeenCalled()

    // Verifica que el contenedor tenga el data-test requerido
    expect(wrapper.find('[data-test="card-integraciones"]').exists()).toBe(true)

    // Token enmascarado por defecto
    const tokenDisplay = wrapper.find('[data-test="token-display"]')
    expect(tokenDisplay.exists()).toBe(true)
    expect(tokenDisplay.text()).toContain('••••••••')
    expect(tokenDisplay.text()).not.toContain('eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9')

    // Badge de estado activo
    expect(wrapper.text()).toContain('Activo (365 días restantes)')

    // Aplicación conectada en la lista
    expect(wrapper.text()).toContain('Claude (Anthropic)')
    expect(wrapper.text()).toContain('read:telemetria')
  })

  it('permite alternar entre revelar y ocultar el token', async () => {
    const wrapper = mount(PerfilIntegracionesCard)
    await flushPromises()

    const btnToggle = wrapper.find('[data-test="btn-toggle-token"]')
    expect(btnToggle.exists()).toBe(true)

    // Revelar
    await btnToggle.trigger('click')
    const tokenDisplayRevelado = wrapper.find('[data-test="token-display"]')
    expect(tokenDisplayRevelado.text()).toContain(mockMcpData.token)

    // Ocultar
    await btnToggle.trigger('click')
    const tokenDisplayOculto = wrapper.find('[data-test="token-display"]')
    expect(tokenDisplayOculto.text()).toContain('••••••••')
  })

  it('copia el token al portapapeles y muestra toast de confirmación', async () => {
    const wrapper = mount(PerfilIntegracionesCard)
    await flushPromises()

    const btnCopiarToken = wrapper.find('[data-test="btn-copiar-token"]')
    expect(btnCopiarToken.exists()).toBe(true)

    await btnCopiarToken.trigger('click')

    expect(writeTextMock).toHaveBeenCalledWith(mockMcpData.token)
    expect(wrapper.find('[data-test="toast-feedback"]').exists()).toBe(true)
    expect(wrapper.find('[data-test="toast-feedback"]').text()).toContain(
      '¡Token copiado al portapapeles!',
    )
  })

  it('copia la configuración de Claude Desktop formateada en JSON', async () => {
    const wrapper = mount(PerfilIntegracionesCard)
    await flushPromises()

    const btnCopiarClaude = wrapper.find('[data-test="btn-copiar-config-claude"]')
    expect(btnCopiarClaude.exists()).toBe(true)

    await btnCopiarClaude.trigger('click')

    const expectedJson = JSON.stringify(mockMcpData.config_claude_desktop, null, 2)
    expect(writeTextMock).toHaveBeenCalledWith(expectedJson)
    expect(wrapper.find('[data-test="toast-feedback"]').exists()).toBe(true)
    expect(wrapper.find('[data-test="toast-feedback"]').text()).toContain(
      '¡Configuración copiada al portapapeles!',
    )
  })

  it('muestra badge expirado cuando días restantes <= 0', async () => {
    obtenerMcpTokenMock.mockResolvedValueOnce({
      ...mockMcpData,
      dias_restantes: 0,
    })

    const wrapper = mount(PerfilIntegracionesCard)
    await flushPromises()

    expect(wrapper.text()).toContain('Expirado')
  })

  it('abre modal de confirmación antes de regenerar el token y actualiza estado', async () => {
    const nuevoTokenData = {
      ...mockMcpData,
      token: 'dmq_live_nuevo_token_regenerado',
    }
    regenerarMcpTokenMock.mockResolvedValueOnce(nuevoTokenData)

    const wrapper = mount(PerfilIntegracionesCard)
    await flushPromises()

    // Abrir modal
    const btnRegenerar = wrapper.find('[data-test="btn-regenerar-token"]')
    await btnRegenerar.trigger('click')

    const modal = wrapper.find('[data-test="modal-confirmar-regenerar"]')
    expect(modal.exists()).toBe(true)

    // Confirmar en modal
    const btnConfirmar = wrapper.find('[data-test="btn-confirmar-regenerar-modal"]')
    await btnConfirmar.trigger('click')
    await flushPromises()

    expect(regenerarMcpTokenMock).toHaveBeenCalled()
    // Modal debe cerrarse
    expect(wrapper.find('[data-test="modal-confirmar-regenerar"]').exists()).toBe(false)
  })

  it('revoca una conexión OAuth al pulsar el botón correspondiente', async () => {
    revocarAplicacionConectadaMock.mockResolvedValueOnce({
      exito: true,
      mensaje: 'Conexión revocada exitosamente',
    })

    const wrapper = mount(PerfilIntegracionesCard)
    await flushPromises()

    const btnRevocar = wrapper.find('[data-test="btn-revocar-claude-ai"]')
    expect(btnRevocar.exists()).toBe(true)

    await btnRevocar.trigger('click')
    await flushPromises()

    expect(revocarAplicacionConectadaMock).toHaveBeenCalledWith('claude-ai')
    // Ya no debe figurar claude-ai
    expect(wrapper.find('[data-test="btn-revocar-claude-ai"]').exists()).toBe(false)
    expect(wrapper.find('[data-test="sin-aplicaciones"]').exists()).toBe(true)
  })
})
