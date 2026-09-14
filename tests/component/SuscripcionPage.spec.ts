import { mount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { useAuthStore } from '@/features/auth/stores/authStore'

const { listarPlanesPublicosMock, iniciarCheckoutSuscripcionMock } = vi.hoisted(() => ({
  listarPlanesPublicosMock: vi.fn(),
  iniciarCheckoutSuscripcionMock: vi.fn(),
}))

vi.mock('@/core/services/suscripcionService', () => ({
  listarPlanesPublicos: listarPlanesPublicosMock,
  iniciarCheckoutSuscripcion: iniciarCheckoutSuscripcionMock,
}))

import SuscripcionPage from '@/app/views/SuscripcionPage.vue'

const PLAN_PRO = {
  id: 'plan-pro',
  nombre: 'PRO',
  descripcion: 'Telemetría avanzada',
  precio_mensual_ars: 5000,
  visibilidad: 'PUBLICO' as const,
  retencion_dias: 365,
  granularidad_minutos: 1,
  max_dispositivos: 10,
  canales_notificacion: ['email'],
  creado_en: '2026-01-01T00:00:00Z',
  actualizado_en: '2026-01-01T00:00:00Z',
}

describe('app/views/SuscripcionPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    listarPlanesPublicosMock.mockResolvedValue([PLAN_PRO])
  })

  it('carga y muestra el catálogo de planes públicos', async () => {
    const wrapper = mount(SuscripcionPage)
    await flushPromises()

    expect(listarPlanesPublicosMock).toHaveBeenCalledOnce()
    expect(wrapper.text()).toContain('PRO')
    expect(wrapper.text()).toContain('Telemetría avanzada')
    expect(wrapper.text()).toContain('$5.000')
  })

  it('muestra el estado free por defecto', async () => {
    const wrapper = mount(SuscripcionPage)
    await flushPromises()

    expect(wrapper.text()).toContain('Free')
    expect(wrapper.text()).toContain('7 días')
  })

  it('muestra el nombre del plan cuando la organización tiene PRO vigente', async () => {
    useAuthStore().restaurarSesion({
      usuario: 'admin',
      rol: 'admin',
      plan_nombre: 'PRO',
      modo_free: false,
      retention_days: 365,
      notificaciones_habilitadas: true,
    })

    const wrapper = mount(SuscripcionPage)
    await flushPromises()

    expect(wrapper.text()).toContain('PRO')
    expect(wrapper.text()).not.toContain('histórico de')
  })

  it('al suscribirse, llama al checkout y redirige a init_point', async () => {
    iniciarCheckoutSuscripcionMock.mockResolvedValue({
      preapproval_id: 'preap-1',
      init_point: 'https://mp.example/checkout/preap-1',
    })
    const originalLocation = window.location
    // @ts-expect-error -- jsdom no permite reasignar location directamente
    delete window.location
    window.location = { href: '' } as unknown as Location

    const wrapper = mount(SuscripcionPage)
    await flushPromises()

    await wrapper.get('[data-test="boton-suscribirse"]').trigger('click')
    await flushPromises()

    expect(iniciarCheckoutSuscripcionMock).toHaveBeenCalledWith('plan-pro')
    expect(window.location.href).toBe('https://mp.example/checkout/preap-1')

    window.location = originalLocation
  })

  it('muestra un mensaje de error si falla el checkout', async () => {
    iniciarCheckoutSuscripcionMock.mockRejectedValue(new Error('El servidor rechazó la solicitud'))

    const wrapper = mount(SuscripcionPage)
    await flushPromises()

    await wrapper.get('[data-test="boton-suscribirse"]').trigger('click')
    await flushPromises()

    expect(wrapper.text()).toContain('El servidor rechazó la solicitud')
  })

  it('muestra un mensaje de error si falla la carga de planes', async () => {
    listarPlanesPublicosMock.mockRejectedValue(new Error('Backend caído'))

    const wrapper = mount(SuscripcionPage)
    await flushPromises()

    expect(wrapper.text()).toContain('Backend caído')
  })
})
