import { describe, expect, it } from 'vitest'

import { agruparFacturasPorPeriodo } from '@/core/dominio/agruparFacturas'
import type { FacturaDistribuidoraDocumentoDTO } from '@/core/types/facturas'

function documentoPotencia(
  overrides: Partial<FacturaDistribuidoraDocumentoDTO> = {},
): FacturaDistribuidoraDocumentoDTO {
  return {
    id: 'upp-2026-08-potencia',
    plantaId: 'upp',
    periodo: '2026-08',
    proveedor: 'EDELAP',
    tipoDato: 'potencia',
    numeroFactura: '0020-01988580',
    importeTotalArs: 21031736.78,
    tarifa: 'T5M12',
    diasFacturados: 30,
    energiaActivaPuntaKwh: null,
    energiaActivaRestoKwh: null,
    energiaActivaValleKwh: null,
    energiaActivaTotalKwh: null,
    energiaFacturadaKwh: null,
    potenciaContratadaPuntaKw: 800,
    potenciaContratadaFueraPuntaKw: 850,
    potenciaAdquiridaPuntaKw: 1049,
    potenciaAdquiridaFueraPuntaKw: 1082,
    potenciaExcedidaPuntaKw: 249,
    potenciaExcedidaFueraPuntaKw: 232,
    importePotenciaArs: 7664856.62,
    importeEnergiaArs: null,
    valorEnergiaArsKwhPromedio: null,
    ...overrides,
  }
}

function documentoEnergia(
  overrides: Partial<FacturaDistribuidoraDocumentoDTO> = {},
): FacturaDistribuidoraDocumentoDTO {
  return {
    id: 'upp-2026-08-energia',
    plantaId: 'upp',
    periodo: '2026-08',
    proveedor: 'CAMMESA',
    tipoDato: 'energia',
    numeroFactura: 'CAM-2026-08-00312',
    importeTotalArs: 638572.35,
    tarifa: null,
    diasFacturados: 30,
    energiaActivaPuntaKwh: 68310,
    energiaActivaRestoKwh: 187506,
    energiaActivaValleKwh: 59994,
    energiaActivaTotalKwh: 315810,
    energiaFacturadaKwh: 315810,
    potenciaContratadaPuntaKw: null,
    potenciaContratadaFueraPuntaKw: null,
    potenciaAdquiridaPuntaKw: null,
    potenciaAdquiridaFueraPuntaKw: null,
    potenciaExcedidaPuntaKw: null,
    potenciaExcedidaFueraPuntaKw: null,
    importePotenciaArs: null,
    importeEnergiaArs: 638572.35,
    valorEnergiaArsKwhPromedio: 2.022,
    ...overrides,
  }
}

describe('features/facturas/dominio/agruparFacturasPorPeriodo', () => {
  it('combina el documento de potencia (EDELAP) y el de energía (CAMMESA) del mismo período en una fila', () => {
    const resultado = agruparFacturasPorPeriodo([documentoPotencia(), documentoEnergia()])

    expect(resultado).toHaveLength(1)
    expect(resultado[0]).toMatchObject({
      periodo: '2026-08',
      proveedorPotencia: 'EDELAP',
      proveedorEnergia: 'CAMMESA',
      tarifa: 'T5M12',
      potenciaAdquiridaPuntaKw: 1049,
      potenciaExcedidaPuntaKw: 249,
      energiaFacturadaKwh: 315810,
      valorEnergiaArsKwhPromedio: 2.022,
    })
  })

  it('suma el importeTotalArs de ambos documentos (cada uno es una factura completa, no una porción)', () => {
    const resultado = agruparFacturasPorPeriodo([documentoPotencia(), documentoEnergia()])
    expect(resultado[0]!.importeTotalArs).toBeCloseTo(21031736.78 + 638572.35, 2)
  })

  it('un período con un solo documento (solo energía, potencia todavía sin cargar) deja los campos de potencia en null, no en 0', () => {
    const resultado = agruparFacturasPorPeriodo([documentoEnergia({ periodo: '2026-09' })])

    expect(resultado).toHaveLength(1)
    expect(resultado[0]!.proveedorPotencia).toBeNull()
    expect(resultado[0]!.potenciaAdquiridaPuntaKw).toBeNull()
    expect(resultado[0]!.potenciaExcedidaPuntaKw).toBeNull()
    expect(resultado[0]!.energiaFacturadaKwh).toBe(315810)
    expect(resultado[0]!.importeTotalArs).toBeCloseTo(638572.35, 2)
  })

  it('varios períodos producen una fila por período, ordenadas por aparición', () => {
    const resultado = agruparFacturasPorPeriodo([
      documentoPotencia({ periodo: '2026-07', id: 'p-07' }),
      documentoEnergia({ periodo: '2026-07', id: 'e-07' }),
      documentoPotencia({ periodo: '2026-08', id: 'p-08' }),
      documentoEnergia({ periodo: '2026-08', id: 'e-08' }),
    ])
    expect(resultado.map((f) => f.periodo)).toEqual(['2026-07', '2026-08'])
  })

  it('sin documentos, devuelve una lista vacía', () => {
    expect(agruparFacturasPorPeriodo([])).toEqual([])
  })
})
