import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { listarDispositivos, listarPlantas } from '@/core/services/telemetry'
import DispositivosPage from '@/app/views/DispositivosPage.vue'
import { useAuthStore } from '@/features/auth/stores/authStore'

vi.mock('@/core/services/telemetry', () => ({
  listarDispositivos: vi.fn().mockResolvedValue([]),
  listarPlantas: vi.fn().mockResolvedValue([]),
}))

vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn() }),
}))

describe('app/views/DispositivosPage.vue', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.mocked(listarDispositivos).mockClear()
    vi.mocked(listarPlantas).mockClear()
  })

  it('pasa puedeEscribir=true desde el store de auth a DispositivosView', () => {
    useAuthStore().iniciarSesion('operador-1', {})
    useAuthStore().sesion!.rol = 'operador'

    const wrapper = mount(DispositivosPage)
    expect(wrapper.findComponent({ name: 'DispositivosView' }).props('puedeEscribir')).toBe(true)
  })

  it.each([
    ['superadmin', true],
    ['admin', false],
    ['operador', false],
  ] as const)('%s: puede calibrar = %s', (rol, puede) => {
    useAuthStore().iniciarSesion('usuario-1', {})
    useAuthStore().sesion!.rol = rol
    const vista = mount(DispositivosPage).findComponent({ name: 'DispositivosView' })
    expect(vista.props('puedeCalibrar')).toBe(puede)
    expect(vista.props('puedeEscribir')).toBe(true)
  })

  it('pasa puedeEscribir=false sin sesión iniciada', () => {
    const wrapper = mount(DispositivosPage)
    expect(wrapper.findComponent({ name: 'DispositivosView' }).props('puedeEscribir')).toBe(false)
  })
})
