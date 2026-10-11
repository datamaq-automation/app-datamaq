import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@/core/http/client', () => ({
  httpClient: {
    get: vi.fn(),
  },
}))

import { httpClient } from '@/core/http/client'
import { listarFacturas, obtenerCostoEstimado } from '@/core/services/facturasService'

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

describe('core/services/facturasService - obtenerCostoEstimado', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('obtenerCostoEstimado retorna el costo estimado con los campos esperados', async () => {
    const plantaId = 'planta-1'
    getMock.mockResolvedValueOnce({
      data: {
        plantaId,
        periodoActual: '2024-10',
        kwhConsumidoPeriodoActual: 5000,
        valorEnergiaArsKwhPromedio: 10.358,
        costoEnergiaArs: 51790,
        periodoFacturaOrigen: '2024-09',
        avisoTarifaDesactualizada: false,
        costoPotenciaArs: null,
        motivoPotenciaSinDato: 'demanda_maxima_no_disponible',
      },
    })

    const resultado = await obtenerCostoEstimado(plantaId)

    expect(resultado).toMatchObject({
      plantaId,
      periodoActual: '2024-10',
      kwhConsumidoPeriodoActual: 5000,
      valorEnergiaArsKwhPromedio: 10.358,
      costoEnergiaArs: 51790,
    })
    expect(getMock).toHaveBeenCalledWith('/api/v1/sge/plantas/planta-1/costo-estimado')
  })

  it('obtenerCostoEstimado encodeURIComponent el plantaId', async () => {
    const plantaId = 'planta con espacios'
    getMock.mockResolvedValueOnce({
      data: {
        plantaId,
        periodoActual: '2024-10',
        kwhConsumidoPeriodoActual: null,
        valorEnergiaArsKwhPromedio: null,
        costoEnergiaArs: null,
        periodoFacturaOrigen: null,
        avisoTarifaDesactualizada: false,
        costoPotenciaArs: null,
        motivoPotenciaSinDato: null,
      },
    })

    await obtenerCostoEstimado(plantaId)

    expect(getMock).toHaveBeenCalledWith(
      '/api/v1/sge/plantas/planta%20con%20espacios/costo-estimado',
    )
  })

  it('obtenerCostoEstimado propaga el error si la respuesta es inválida', async () => {
    getMock.mockResolvedValueOnce({
      data: { no: 'tiene plantaId' },
    })

    await expect(obtenerCostoEstimado('planta-1')).rejects.toThrow()
  })

  it('obtenerCostoEstimado asume costoEstimadoHabilitado=true y motivo null si el backend no los envía', async () => {
    getMock.mockResolvedValueOnce({
      data: { plantaId: 'planta-1', periodoActual: '2024-10' },
    })

    const resultado = await obtenerCostoEstimado('planta-1')

    expect(resultado.costoEstimadoHabilitado).toBe(true)
    expect(resultado.motivoCostoNoDisponible).toBeNull()
  })

  it('obtenerCostoEstimado conserva costoEstimadoHabilitado=false y el motivo que envía el backend', async () => {
    getMock.mockResolvedValueOnce({
      data: {
        plantaId: 'planta-1',
        periodoActual: '2024-10',
        costoEstimadoHabilitado: false,
        motivoCostoNoDisponible: 'Estructura tarifaria en revisión',
      },
    })

    const resultado = await obtenerCostoEstimado('planta-1')

    expect(resultado.costoEstimadoHabilitado).toBe(false)
    expect(resultado.motivoCostoNoDisponible).toBe('Estructura tarifaria en revisión')
  })
})
