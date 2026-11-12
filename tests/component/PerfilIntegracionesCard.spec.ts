import { flushPromises, mount } from '@vue/test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import PerfilIntegracionesCard from '@/features/perfil/components/PerfilIntegracionesCard.vue'

const { listarIntegracionesUsuarioMock, revocarIntegracionUsuarioMock } = vi.hoisted(() => ({
  listarIntegracionesUsuarioMock: vi.fn(),
  revocarIntegracionUsuarioMock: vi.fn(),
}))

vi.mock('@/core/services/oauth', () => ({
  listarIntegracionesUsuario: listarIntegracionesUsuarioMock,
  revocarIntegracionUsuario: revocarIntegracionUsuarioMock,
}))

const CONEXIONES = [
  {
    client_id: 'claude-ai',
    client_name: 'Claude (Anthropic)',
    scope: 'read:telemetria read:analitica',
    created_at: '2026-10-10T20:28:00Z',
  },
]

describe('PerfilIntegracionesCard (#52)', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
    listarIntegracionesUsuarioMock.mockResolvedValue(CONEXIONES)
  })

  it('lista las conexiones activas desde /api/v1/usuarios/integraciones con sus permisos', async () => {
    const wrapper = mount(PerfilIntegracionesCard)
    await flushPromises()

    expect(listarIntegracionesUsuarioMock).toHaveBeenCalled()
    const fila = wrapper.find('[data-test="app-claude-ai"]')
    expect(fila.exists()).toBe(true)
    expect(fila.text()).toContain('Claude (Anthropic)')
    expect(fila.text()).toContain('Permisos: read:telemetria, read:analitica')
  })

  it('no muestra token personal ni configuración de Claude Desktop', async () => {
    const wrapper = mount(PerfilIntegracionesCard)
    await flushPromises()

    expect(wrapper.find('[data-test="btn-copiar-token"]').exists()).toBe(false)
    expect(wrapper.find('[data-test="btn-regenerar-token"]').exists()).toBe(false)
    expect(wrapper.find('[data-test="seccion-mcp-token"]').exists()).toBe(false)
    expect(wrapper.text()).not.toContain('Copiar Token')
    expect(wrapper.text()).not.toContain('Regenerar Token')
    expect(wrapper.text()).not.toContain('Copiar Configuración de Claude Desktop')
  })

  it('muestra estado vacío cuando no hay conexiones', async () => {
    listarIntegracionesUsuarioMock.mockResolvedValueOnce([])
    const wrapper = mount(PerfilIntegracionesCard)
    await flushPromises()

    expect(wrapper.find('[data-test="sin-aplicaciones"]').exists()).toBe(true)
    expect(wrapper.find('[data-test="lista-aplicaciones-conectadas"]').exists()).toBe(false)
  })

  it('revoca una conexión y la quita de la lista', async () => {
    revocarIntegracionUsuarioMock.mockResolvedValueOnce({
      client_id: 'claude-ai',
      status: 'revocada',
    })
    const wrapper = mount(PerfilIntegracionesCard)
    await flushPromises()

    await wrapper.find('[data-test="btn-revocar-claude-ai"]').trigger('click')
    await flushPromises()

    expect(revocarIntegracionUsuarioMock).toHaveBeenCalledWith('claude-ai')
    expect(wrapper.find('[data-test="app-claude-ai"]').exists()).toBe(false)
  })

  it('muestra error con reintento si no se pueden cargar las conexiones', async () => {
    listarIntegracionesUsuarioMock.mockRejectedValueOnce(new Error('Sin conexión'))
    const wrapper = mount(PerfilIntegracionesCard)
    await flushPromises()

    expect(wrapper.find('[role="alert"]').text()).toContain('Sin conexión')
    expect(wrapper.text()).toContain('Reintentar')
  })

  it('renderiza el botón para conectar con Claude.ai y abre el modal MCP al hacer clic (Issue #188 / #192)', async () => {
    const wrapper = mount(PerfilIntegracionesCard)
    await flushPromises()

    const btnModal = wrapper.find('[data-test="btn-abrir-modal-mcp"]')
    expect(btnModal.exists()).toBe(true)
    expect(btnModal.text()).toContain('Conectar con Claude.ai')
    expect(wrapper.find('[data-test="badge-perfil-web-1clic"]').text()).toContain('Web 1-Clic')

    expect(wrapper.find('[data-test="modal-conectar-mcp"]').exists()).toBe(false)
    await btnModal.trigger('click')
    expect(wrapper.find('[data-test="modal-conectar-mcp"]').exists()).toBe(true)
  })
})
