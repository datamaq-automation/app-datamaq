import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@/core/http/client', () => ({
  httpClient: {
    get: vi.fn(),
  },
}))

import { httpClient } from '@/core/http/client'
import { listarFacturas } from '@/core/services/facturasService'

const getMock = vi.mocked(httpClient.get)

describe('core/services/facturasService', () => {
  const facturaMock = {
    id: 'fac-1',
    plantaId: 'planta-1',
    periodo: '2026-08',
    distribuidora: 'EDELAP',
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

  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('listarFacturas parsea una lista válida y descarta ítems inválidos', async () => {
    getMock.mockResolvedValueOnce({
      data: [facturaMock, { ...facturaMock, id: 'fac-invalida', periodo: 'invalido' }],
    })

    const resultado = await listarFacturas('planta-1')

    expect(resultado).toEqual([facturaMock])
    expect(getMock).toHaveBeenCalledWith('/api/v1/sge/plantas/planta-1/facturas-distribuidora')
  })

  it('listarFacturas propaga el error si la respuesta no es una lista', async () => {
    getMock.mockResolvedValueOnce({ data: { no: 'es una lista' } })

    await expect(listarFacturas('planta-1')).rejects.toThrow()
  })
})
