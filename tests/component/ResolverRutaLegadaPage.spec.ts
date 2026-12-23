import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import ResolverRutaLegadaPage from '@/app/views/ResolverRutaLegadaPage.vue'
import { useAuthStore } from '@/features/auth/stores/authStore'
import { useDispositivosStore } from '@/features/telemetria/stores/dispositivos'
import { dispositivoValido, plantaValida } from '../fixtures'

const { rutaMock, replaceMock } = vi.hoisted(() => ({
  rutaMock: { fullPath: '/', query: {} as Record<string, string> },
  replaceMock: vi.fn(),
}))

vi.mock('vue-router', () => ({
  useRoute: () => rutaMock,
  useRouter: () => ({ replace: replaceMock }),
}))

describe('app/views/ResolverRutaLegadaPage.vue', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    rutaMock.query = {}
    replaceMock.mockReset()
  })

  function prepararStores(plantaActiva: string | null, error: string | null = null) {
    const dispositivos = useDispositivosStore()
    const cargarPlantas = vi.spyOn(dispositivos, 'cargarPlantas').mockImplementation(async () => {
      dispositivos.plantas = plantaActiva ? [{ ...plantaValida, id: plantaActiva }] : []
      dispositivos.error = error
    })
    const cargarCatalogo = vi.spyOn(dispositivos, 'cargarCatalogo').mockImplementation(async () => {
      dispositivos.catalogo = [{ ...dispositivoValido, id: 'd2', planta_id: 'p2' }]
    })
    return { cargarPlantas, cargarCatalogo }
  }

  it('/?dispositivo= carga el catálogo de la organización y redirige a la planta del medidor (CU-2)', async () => {
    rutaMock.query = { dispositivo: 'd2', periodo: '8h' }
    const { cargarCatalogo } = prepararStores('p1')

    mount(ResolverRutaLegadaPage, { props: { destino: 'dashboard' } })
    await flushPromises()

    expect(cargarCatalogo).toHaveBeenCalledWith()
    expect(replaceMock).toHaveBeenCalledWith({
      name: 'dashboard-dispositivo',
      params: { plantaId: 'p2', dispositivoId: 'd2' },
      query: { periodo: '8h' },
    })
  })

  it('sin ?dispositivo= no pide el catálogo y va a la planta activa', async () => {
    const { cargarCatalogo } = prepararStores('p1')

    mount(ResolverRutaLegadaPage, { props: { destino: 'unifilar' } })
    await flushPromises()

    expect(cargarCatalogo).not.toHaveBeenCalled()
    expect(replaceMock).toHaveBeenCalledWith({
      name: 'unifilar',
      params: { plantaId: 'p1' },
      query: {},
    })
  })

  it.each([
    ['superadmin', 'plantas'],
    ['admin', 'planta'],
    ['operador', 'planta'],
  ] as const)('con vistas por rol, %s inicia en «%s»', async (rol, destino) => {
    vi.stubEnv('VITE_FEATURE_VISTAS_POR_ROL', 'true')
    useAuthStore().restaurarSesion({ usuario: 'u', rol })
    prepararStores('p1')

    mount(ResolverRutaLegadaPage, { props: { destino: 'dashboard' } })
    await flushPromises()
    vi.unstubAllEnvs()

    expect(replaceMock).toHaveBeenCalledWith(expect.objectContaining({ name: destino }))
  })

  it('sin plantas muestra el estado vacío y no redirige', async () => {
    prepararStores('')

    const wrapper = mount(ResolverRutaLegadaPage, { props: { destino: 'dashboard' } })
    await flushPromises()

    expect(replaceMock).not.toHaveBeenCalled()
    expect(wrapper.find('[data-test="sin-planta"]').exists()).toBe(true)
  })

  it('con error de red muestra el error y reintenta', async () => {
    const { cargarPlantas } = prepararStores(null, 'Sin conexión')

    const wrapper = mount(ResolverRutaLegadaPage, { props: { destino: 'dashboard' } })
    await flushPromises()
    expect(wrapper.find('[data-test="error-ruta"]').text()).toContain('Sin conexión')

    await wrapper.find('[data-test="reintentar-ruta"]').trigger('click')
    await flushPromises()
    expect(cargarPlantas).toHaveBeenCalledTimes(2)
  })
})
