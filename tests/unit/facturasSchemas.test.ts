import { describe, expect, it } from 'vitest'

import { FacturaDistribuidoraDocumentoSchema } from '@/core/schemas/facturas'

describe('core/schemas/facturas', () => {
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
  }

  it('acepta un documento de potencia (campos de energía ausentes)', () => {
    const resultado = FacturaDistribuidoraDocumentoSchema.safeParse(documentoPotencia)
    expect(resultado.success).toBe(true)
  })

  it('acepta un documento de energía (campos de potencia ausentes)', () => {
    const resultado = FacturaDistribuidoraDocumentoSchema.safeParse(documentoEnergia)
    expect(resultado.success).toBe(true)
  })

  it('acepta campos del otro tipo explícitamente en null', () => {
    const resultado = FacturaDistribuidoraDocumentoSchema.safeParse({
      ...documentoEnergia,
      potenciaContratadaPuntaKw: null,
      potenciaExcedidaPuntaKw: null,
    })
    expect(resultado.success).toBe(true)
  })

  it('rechaza tipoDato fuera de "energia" | "potencia"', () => {
    const resultado = FacturaDistribuidoraDocumentoSchema.safeParse({
      ...documentoEnergia,
      tipoDato: 'ambos',
    })
    expect(resultado.success).toBe(false)
  })

  it.each(['2026/08', '26-08', '2026-13', '2026-00', 'agosto-2026'])(
    'rechaza período con formato inválido: %s',
    (periodo) => {
      const resultado = FacturaDistribuidoraDocumentoSchema.safeParse({
        ...documentoEnergia,
        periodo,
      })
      expect(resultado.success).toBe(false)
    },
  )
})
