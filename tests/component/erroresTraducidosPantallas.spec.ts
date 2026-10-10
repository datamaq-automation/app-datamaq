import { mount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { ApiError, httpClient } from '@/core/http/client'
import { useMaquinasStore } from '@/features/maquinas/stores/maquinas'
import { useFacturasStore } from '@/features/facturas/stores/facturasStore'
import CostoEstimadoFacturaCard from '@/features/facturas/components/CostoEstimadoFacturaCard.vue'
import TarjetaCostoEnergia from '@/features/facturas/components/TarjetaCostoEnergia.vue'
import ModalCalibrarMaquina from '@/features/maquinas/components/ModalCalibrarMaquina.vue'
import SuscripcionPage from '@/app/views/SuscripcionPage.vue'
import { maquinaValida } from '../fixtures'

const {
  listarMaquinasMock,
  obtenerHistogramaMock,
  listarFacturasMock,
  obtenerCostoEstimadoMock,
  listarPlanesPublicosMock,
} = vi.hoisted(() => ({
  listarMaquinasMock: vi.fn(),
  obtenerHistogramaMock: vi.fn(),
  listarFacturasMock: vi.fn(),
  obtenerCostoEstimadoMock: vi.fn(),
  listarPlanesPublicosMock: vi.fn(),
}))

vi.mock('@/core/services/maquinasService', () => ({
  listarMaquinas: listarMaquinasMock,
  crearMaquina: vi.fn(),
  actualizarMaquina: vi.fn(),
  obtenerHistograma: obtenerHistogramaMock,
}))
vi.mock('@/core/services/facturasService', () => ({
  listarFacturas: listarFacturasMock,
  obtenerCostoEstimado: obtenerCostoEstimadoMock,
}))
vi.mock('@/features/facturas/services/costoEstimadoService', () => ({
  costoEstimadoService: { obtenerCostoEstimado: obtenerCostoEstimadoMock },
}))
vi.mock('@/core/services/suscripcionService', () => ({
  listarPlanesPublicos: listarPlanesPublicosMock,
  iniciarCheckoutSuscripcion: vi.fn(),
}))

/**
 * Pasa una respuesta de error del backend por el interceptor real de `httpClient`
 * y devuelve el `ApiError` resultante, tal como lo recibe cualquier pantalla.
 */
async function errorDelBackend(status: number, data: unknown): Promise<ApiError> {
  const manejador = httpClient.interceptors.response?.handlers?.[0]?.rejected
  try {
    await manejador?.({ response: { status, data, headers: {} }, message: 'Request failed' })
  } catch (e) {
    return e as ApiError
  }
  throw new Error('El interceptor no rechazó la respuesta de error')
}

function expectTextoEnEspanol(texto: string | null | undefined, codigo: string): void {
  expect(texto).toBeTruthy()
  expect(texto).not.toContain(codigo)
  expect(texto).not.toMatch(/^[a-z0-9_]+$/)
}

describe('pantallas: errores del backend se muestran en español', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  it('maquinas store (listarMaquinas) muestra maquina_no_encontrada traducido', async () => {
    listarMaquinasMock.mockRejectedValueOnce(
      await errorDelBackend(404, { detail: 'maquina_no_encontrada' }),
    )
    const store = useMaquinasStore()
    await store.listarMaquinas()
    expect(store.error).toBe('No se encontró la máquina.')
    expectTextoEnEspanol(store.error, 'maquina_no_encontrada')
  })

  it('facturas store (cargarHistorico) muestra planta_no_encontrada traducido', async () => {
    listarFacturasMock.mockRejectedValueOnce(
      await errorDelBackend(404, { detail: 'planta_no_encontrada' }),
    )
    const store = useFacturasStore()
    await store.cargarHistorico('planta-x')
    expect(store.error).toBe('No se encontró la planta.')
    expectTextoEnEspanol(store.error, 'planta_no_encontrada')
  })

  it('CostoEstimadoFacturaCard muestra sin_organizacion_asignada traducido', async () => {
    obtenerCostoEstimadoMock.mockRejectedValueOnce(
      await errorDelBackend(403, { detail: 'sin_organizacion_asignada' }),
    )
    const wrapper = mount(CostoEstimadoFacturaCard, { props: { plantaId: 'p1' } })
    await flushPromises()
    expect(wrapper.text()).toContain('Tu usuario no tiene una organización asignada.')
    expect(wrapper.text()).not.toContain('sin_organizacion_asignada')
  })

  it('TarjetaCostoEnergia muestra usuario_inactivo traducido', async () => {
    obtenerCostoEstimadoMock.mockRejectedValueOnce(
      await errorDelBackend(403, { mensaje: 'usuario_inactivo' }),
    )
    const wrapper = mount(TarjetaCostoEnergia, { props: { plantaId: 'p1' } })
    await flushPromises()
    expect(wrapper.text()).toContain('Tu cuenta está deshabilitada.')
    expect(wrapper.text()).not.toContain('usuario_inactivo')
  })

  it('ModalCalibrarMaquina muestra el error del histograma traducido', async () => {
    obtenerHistogramaMock.mockRejectedValueOnce(
      await errorDelBackend(404, { detail: 'dispositivo_no_encontrado' }),
    )
    const wrapper = mount(ModalCalibrarMaquina, {
      props: { abierto: true, maquina: maquinaValida },
    })
    await flushPromises()
    const error = wrapper.find('[data-test="calibrar-error-histograma"]')
    expect(error.exists()).toBe(true)
    expect(error.text()).toContain('No se encontró el dispositivo.')
    expect(error.text()).not.toContain('dispositivo_no_encontrado')
  })

  it('SuscripcionPage muestra el error de carga de planes traducido', async () => {
    listarPlanesPublicosMock.mockRejectedValueOnce(
      await errorDelBackend(500, { mensaje: 'Ocurrió un error interno en el servidor.' }),
    )
    const wrapper = mount(SuscripcionPage, { global: { stubs: { RouterLink: true } } })
    await flushPromises()
    expect(wrapper.text()).toContain('Ocurrió un error interno en el servidor.')
  })

  it('SuscripcionPage no muestra un código snake_case desconocido: va el genérico por status', async () => {
    listarPlanesPublicosMock.mockRejectedValueOnce(
      await errorDelBackend(404, { detail: 'plan_inexistente_x' }),
    )
    const wrapper = mount(SuscripcionPage, { global: { stubs: { RouterLink: true } } })
    await flushPromises()
    expect(wrapper.text()).toContain('No se encontró el recurso solicitado.')
    expect(wrapper.text()).not.toContain('plan_inexistente_x')
  })
})
