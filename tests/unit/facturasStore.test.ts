import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@/core/services/facturasService', () => ({
  listarFacturas: vi.fn(),
}))

import { listarFacturas as listarFacturasService } from '@/core/services/facturasService'
import { useFacturasStore } from '@/features/facturas/stores/facturasStore'

const listarFacturasMock = vi.mocked(listarFacturasService)

describe('features/facturas/stores/facturasStore', () => {
  const factura0808 = {
    id: 'fac-agosto',
    plantaId: 'planta-1',
    periodo: '2026-08',
    proveedorEnergia: 'CAMMESA',
    proveedorPotencia: 'EDELAP',
    numeroFactura: '0001-00012345',
    tarifa: 'T5M12',
    diasFacturados: 31,
    energiaActivaPuntaKwh: 4000,
    energiaActivaRestoKwh: 5000,
    energiaActivaValleKwh: 3500,
    energiaFacturadaKwh: 12500,
    potenciaContratadaPuntaKw: 100,
    potenciaContratadaFueraPuntaKw: 120,
    potenciaAdquiridaPuntaKw: 80,
    potenciaAdquiridaFueraPuntaKw: 95,
    potenciaExcedidaPuntaKw: 0,
    potenciaExcedidaFueraPuntaKw: 5,
    importePotenciaArs: 150000,
    importeEnergiaArs: 450000,
    importeTotalArs: 600000,
    valorEnergiaArsKwhPromedio: 36,
  }
  const factura0708 = { ...factura0808, id: 'fac-julio', periodo: '2026-07' }

  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
  })

  it('cargarHistorico ordena por período ascendente y setea cargando/error en las transiciones correctas', async () => {
    listarFacturasMock.mockResolvedValueOnce([factura0808, factura0708])
    const store = useFacturasStore()

    const promesa = store.cargarHistorico('planta-1')
    expect(store.cargando).toBe(true)
    await promesa

    expect(store.cargando).toBe(false)
    expect(store.error).toBeNull()
    expect(store.facturas.map((f) => f.periodo)).toEqual(['2026-07', '2026-08'])
  })

  it('cargarHistorico en error deja facturas sin tocar y error con mensaje legible', async () => {
    const store = useFacturasStore()
    store.facturas = [factura0808]
    listarFacturasMock.mockRejectedValueOnce(new Error('fallo de red'))

    await store.cargarHistorico('planta-1')

    expect(store.error).toBe('fallo de red')
    expect(store.facturas).toEqual([factura0808])
  })

  it('facturasOrdenadas y tieneFacturas reflejan el estado ordenado por período', async () => {
    listarFacturasMock.mockResolvedValueOnce([factura0808, factura0708])
    const store = useFacturasStore()

    await store.cargarHistorico('planta-1')

    expect(store.tieneFacturas).toBe(true)
    expect(store.facturasOrdenadas.map((f) => f.periodo)).toEqual(['2026-07', '2026-08'])
  })
})
