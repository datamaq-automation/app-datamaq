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
  const documentoPotencia = {
    id: 'fac-1-potencia',
    plantaId: 'planta-1',
    periodo: '2026-08',
    proveedor: 'EDELAP',
    tipoDato: 'potencia',
    numeroFactura: '0001-00012345',
    importeTotalArs: 600000,
    tarifa: 'T5M12',
    diasFacturados: 31,
    potenciaContratadaPuntaKw: 100,
    potenciaContratadaFueraPuntaKw: 120,
    potenciaAdquiridaPuntaKw: 80,
    potenciaAdquiridaFueraPuntaKw: 95,
    potenciaExcedidaPuntaKw: 0,
    potenciaExcedidaFueraPuntaKw: 5,
    importePotenciaArs: 150000,
  }

  const documentoEnergia = {
    id: 'fac-1-energia',
    plantaId: 'planta-1',
    periodo: '2026-08',
    proveedor: 'CAMMESA',
    tipoDato: 'energia',
    numeroFactura: 'CAM-2026-08-1',
    importeTotalArs: 450000,
    energiaActivaPuntaKwh: 4000,
    energiaActivaRestoKwh: 5000,
    energiaActivaValleKwh: 3500,
    energiaFacturadaKwh: 12500,
    importeEnergiaArs: 450000,
    valorEnergiaArsKwhPromedio: 36,
    energiaRegistradaPuntaKwh: null,
    energiaRegistradaRestoKwh: null,
    energiaRegistradaValleKwh: null,
    energiaRegistradaTotalKwh: null,
    energiaReactivaPuntaKvarh: null,
    energiaReactivaRestoKvarh: null,
    energiaReactivaValleKvarh: null,
  }

  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('listarFacturas agrupa los documentos de energía y potencia del mismo período en una fila', async () => {
    getMock.mockResolvedValueOnce({
      data: [documentoPotencia, documentoEnergia],
    })

    const resultado = await listarFacturas('planta-1')

    expect(resultado).toHaveLength(1)
    expect(resultado[0]).toMatchObject({
      periodo: '2026-08',
      proveedorPotencia: 'EDELAP',
      proveedorEnergia: 'CAMMESA',
      potenciaAdquiridaPuntaKw: 80,
      energiaFacturadaKwh: 12500,
      importeTotalArs: 600000 + 450000,
    })
    expect(getMock).toHaveBeenCalledWith('/api/v1/sge/plantas/planta-1/facturas-distribuidora')
  })

  it('listarFacturas descarta documentos inválidos y agrupa el resto', async () => {
    getMock.mockResolvedValueOnce({
      data: [documentoPotencia, documentoEnergia, { ...documentoEnergia, periodo: 'invalido' }],
    })

    const resultado = await listarFacturas('planta-1')

    expect(resultado).toHaveLength(1)
    expect(resultado[0]!.periodo).toBe('2026-08')
  })

  it('listarFacturas propaga el error si la respuesta no es una lista', async () => {
    getMock.mockResolvedValueOnce({ data: { no: 'es una lista' } })

    await expect(listarFacturas('planta-1')).rejects.toThrow()
  })
})
