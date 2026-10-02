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
    energiaRegistradaPuntaKwh: null,
    energiaRegistradaRestoKwh: null,
    energiaRegistradaValleKwh: null,
    energiaRegistradaTotalKwh: null,
    energiaReactivaPuntaKvarh: null,
    energiaReactivaRestoKvarh: null,
    energiaReactivaValleKvarh: null,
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

  it('conserva la energía registrada del documento de potencia (T1)', () => {
    const doc = FacturaDistribuidoraDocumentoSchema.parse({
      ...documentoPotencia,
      energiaRegistradaPuntaKwh: 68310,
      energiaRegistradaRestoKwh: 187506,
      energiaRegistradaValleKwh: 59994,
      energiaRegistradaTotalKwh: 315810,
      energiaReactivaPuntaKvarh: 29538,
      energiaReactivaRestoKvarh: 83304,
      energiaReactivaValleKvarh: 23202,
    })
    expect(doc.energiaRegistradaTotalKwh).toBe(315810)
    expect(doc.energiaReactivaRestoKvarh).toBe(83304)
    expect(doc.energiaFacturadaKwh).toBeNull()
  })

  it('un backend anterior sin los campos de registrada los parsea en null (T1)', () => {
    const doc = FacturaDistribuidoraDocumentoSchema.parse(documentoPotencia)
    expect(doc.energiaRegistradaPuntaKwh).toBeNull()
    expect(doc.energiaRegistradaTotalKwh).toBeNull()
    expect(doc.energiaReactivaValleKvarh).toBeNull()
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

  it('parsea correctamente los 8 campos regulatorios del MEM cuando están presentes (T1)', () => {
    const docCammesa = {
      ...documentoEnergia,
      potenciaAdquiridaMemKw: 1089.0,
      importePotenciaMemArs: 3079473.0,
      importeAdicionalesMemArs: 14419642.0,
      importeTransporteMemArs: 1785216.0,
      importeOtrosCargosMemArs: 417330.26,
      importeNetoArs: 22551140.0,
      importeImpuestosArs: 6981130.32,
      valorEnergiaIntegralArsKwh: 74.93,
    }
    const parseado = FacturaDistribuidoraDocumentoSchema.parse(docCammesa)
    expect(parseado.potenciaAdquiridaMemKw).toBe(1089.0)
    expect(parseado.importePotenciaMemArs).toBe(3079473.0)
    expect(parseado.importeAdicionalesMemArs).toBe(14419642.0)
    expect(parseado.importeTransporteMemArs).toBe(1785216.0)
    expect(parseado.importeOtrosCargosMemArs).toBe(417330.26)
    expect(parseado.importeNetoArs).toBe(22551140.0)
    expect(parseado.importeImpuestosArs).toBe(6981130.32)
    expect(parseado.valorEnergiaIntegralArsKwh).toBe(74.93)
  })

  it('asigna null por defecto a los 8 campos MEM si vienen omitidos (T2)', () => {
    const parseado = FacturaDistribuidoraDocumentoSchema.parse(documentoEnergia)
    expect(parseado.potenciaAdquiridaMemKw).toBeNull()
    expect(parseado.importePotenciaMemArs).toBeNull()
    expect(parseado.importeAdicionalesMemArs).toBeNull()
    expect(parseado.importeTransporteMemArs).toBeNull()
    expect(parseado.importeOtrosCargosMemArs).toBeNull()
    expect(parseado.importeNetoArs).toBeNull()
    expect(parseado.importeImpuestosArs).toBeNull()
    expect(parseado.valorEnergiaIntegralArsKwh).toBeNull()
  })
})
