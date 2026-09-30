import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@/core/services/facturasService', () => ({
  listarFacturas: vi.fn().mockResolvedValue([]),
  obtenerCostoEstimado: vi.fn().mockResolvedValue({
    plantaId: 'planta-1',
    periodoActual: '2024-10',
    kwhConsumidoPeriodoActual: null,
    valorEnergiaArsKwhPromedio: null,
    costoEnergiaArs: null,
    periodoFacturaOrigen: null,
    avisoTarifaDesactualizada: false,
    costoPotenciaArs: null,
    motivoPotenciaSinDato: null,
  }),
  subirFactura: vi.fn(),
}))

import FacturasPage from '@/app/views/FacturasPage.vue'
import { useFacturasStore } from '@/features/facturas/stores/facturasStore'

const { paramsMock } = vi.hoisted(() => ({
  paramsMock: {} as Record<string, string>,
}))

vi.mock('vue-router', () => ({
  useRoute: () => ({ name: 'facturas', params: paramsMock, query: {} }),
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
}))

describe('app/views/FacturasPage.vue', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    for (const clave of Object.keys(paramsMock)) delete paramsMock[clave]
    paramsMock.plantaId = 'planta-1'
  })

  it('resuelve plantaId de la ruta y llama cargarHistorico al montar', async () => {
    const store = useFacturasStore()
    const spy = vi.spyOn(store, 'cargarHistorico').mockResolvedValue()

    mount(FacturasPage)
    await Promise.resolve()

    expect(spy).toHaveBeenCalledWith('planta-1')
  })
})
