import { describe, expect, it } from 'vitest'

import { FacturaDistribuidoraSchema } from '@/core/schemas/facturas'

describe('core/schemas/facturas', () => {
  const facturaValida = {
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

  it('acepta un DTO válido completo', () => {
    const resultado = FacturaDistribuidoraSchema.safeParse(facturaValida)
    expect(resultado.success).toBe(true)
  })

  it.each(['2026/08', '26-08', '2026-13', '2026-00', 'agosto-2026'])(
    'rechaza período con formato inválido: %s',
    (periodo) => {
      const resultado = FacturaDistribuidoraSchema.safeParse({ ...facturaValida, periodo })
      expect(resultado.success).toBe(false)
    },
  )
})
