import { mount } from '@vue/test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import SeccionIntegraciones from '@/features/auth/components/SeccionIntegraciones.vue'

const { listarIntegracionesUsuarioMock, revocarIntegracionUsuarioMock } = vi.hoisted(() => ({
  listarIntegracionesUsuarioMock: vi.fn(),
  revocarIntegracionUsuarioMock: vi.fn(),
}))

vi.mock('@/core/services/oauth', () => ({
  listarIntegracionesUsuario: listarIntegracionesUsuarioMock,
  revocarIntegracionUsuario: revocarIntegracionUsuarioMock,
}))

describe('SeccionIntegraciones', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
  })

  it('muestra estado vacío cuando el usuario no tiene integraciones activas', async () => {
    listarIntegracionesUsuarioMock.mockResolvedValueOnce([])

    const wrapper = mount(SeccionIntegraciones)
    await wrapper.vm.$nextTick()
    await wrapper.vm.$nextTick()

    expect(listarIntegracionesUsuarioMock).toHaveBeenCalled()
    expect(wrapper.find('[data-test="sin-integraciones"]').exists()).toBe(true)
    expect(wrapper.text()).toContain('No tenés aplicaciones externas')
  })

  it('lista las aplicaciones activas recibidas de la API', async () => {
    listarIntegracionesUsuarioMock.mockResolvedValueOnce([
      {
        client_id: 'claude-ai',
        client_name: 'Claude (Anthropic)',
        scope: 'read:telemetria',
        created_at: '2026-10-10T15:30:00Z',
      },
      {
        client_id: 'custom-mcp',
        client_name: 'Asistente Interno',
        scope: 'read:telemetria read:alertas',
        created_at: null,
      },
    ])

    const wrapper = mount(SeccionIntegraciones)
    await wrapper.vm.$nextTick()
    await wrapper.vm.$nextTick()

    expect(wrapper.text()).toContain('Claude (Anthropic)')
    expect(wrapper.text()).toContain('Asistente Interno')
    expect(wrapper.findAll('[data-test^="integracion-"]')).toHaveLength(2)
  })

  it('revoca una integración al pulsar el botón correspondiente', async () => {
    listarIntegracionesUsuarioMock.mockResolvedValueOnce([
      {
        client_id: 'claude-ai',
        client_name: 'Claude (Anthropic)',
        scope: 'read:telemetria',
        created_at: '2026-10-10T15:30:00Z',
      },
    ])
    revocarIntegracionUsuarioMock.mockResolvedValueOnce({
      client_id: 'claude-ai',
      revocados: 1,
      status: 'ok',
    })

    const wrapper = mount(SeccionIntegraciones)
    await wrapper.vm.$nextTick()
    await wrapper.vm.$nextTick()

    const btnRevocar = wrapper.find('[data-test="btn-revocar-claude-ai"]')
    expect(btnRevocar.exists()).toBe(true)

    await btnRevocar.trigger('click')
    await wrapper.vm.$nextTick()

    expect(revocarIntegracionUsuarioMock).toHaveBeenCalledWith('claude-ai')
    await wrapper.vm.$nextTick()
    expect(wrapper.find('[data-test="btn-revocar-claude-ai"]').exists()).toBe(false)
    expect(wrapper.find('[data-test="sin-integraciones"]').exists()).toBe(true)
  })

  it('muestra mensaje de error si falla la llamada de revocación', async () => {
    listarIntegracionesUsuarioMock.mockResolvedValueOnce([
      {
        client_id: 'claude-ai',
        client_name: 'Claude (Anthropic)',
        scope: 'read:telemetria',
        created_at: '2026-10-10T15:30:00Z',
      },
    ])
    revocarIntegracionUsuarioMock.mockRejectedValueOnce(new Error('Fallo de red'))

    const wrapper = mount(SeccionIntegraciones)
    await wrapper.vm.$nextTick()
    await wrapper.vm.$nextTick()

    const btnRevocar = wrapper.find('[data-test="btn-revocar-claude-ai"]')
    await btnRevocar.trigger('click')
    await wrapper.vm.$nextTick()

    expect(wrapper.text()).toContain('Fallo de red')
  })
})
