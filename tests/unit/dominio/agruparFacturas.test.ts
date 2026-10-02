import { describe, expect, it } from 'vitest'

import { agruparFacturasPorPeriodo } from '@/core/dominio/agruparFacturas'
import type { FacturaDistribuidoraDocumentoDTO } from '@/core/types/facturas'

// Caso de contrato sintético (dos proveedores, un mismo período): no es un dato de producción.

function documentoPotencia(
  overrides: Partial<FacturaDistribuidoraDocumentoDTO> = {},
): FacturaDistribuidoraDocumentoDTO {
  return {
    id: 'planta-1-2026-08-potencia',
    plantaId: 'planta-1',
    periodo: '2026-08',
    proveedor: 'EDELAP',
    tipoDato: 'potencia',
    numeroFactura: '0000-00000001',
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
    energiaRegistradaPuntaKwh: null,
    energiaRegistradaRestoKwh: null,
    energiaRegistradaValleKwh: null,
    energiaRegistradaTotalKwh: null,
    energiaReactivaPuntaKvarh: null,
    energiaReactivaRestoKvarh: null,
    energiaReactivaValleKvarh: null,
    potenciaAdquiridaMemKw: null,
    importePotenciaMemArs: null,
    importeAdicionalesMemArs: null,
    importeTransporteMemArs: null,
    importeOtrosCargosMemArs: null,
    importeNetoArs: null,
    importeImpuestosArs: null,
    valorEnergiaIntegralArsKwh: null,
    ...overrides,
  }
}

function documentoEnergia(
  overrides: Partial<FacturaDistribuidoraDocumentoDTO> = {},
): FacturaDistribuidoraDocumentoDTO {
  return {
    id: 'planta-1-2026-08-energia',
    plantaId: 'planta-1',
    periodo: '2026-08',
    proveedor: 'CAMMESA',
    tipoDato: 'energia',
    numeroFactura: 'CAM-SINTETICA-1',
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
    energiaRegistradaPuntaKwh: null,
    energiaRegistradaRestoKwh: null,
    energiaRegistradaValleKwh: null,
    energiaRegistradaTotalKwh: null,
    energiaReactivaPuntaKvarh: null,
    energiaReactivaRestoKvarh: null,
    energiaReactivaValleKvarh: null,
    potenciaAdquiridaMemKw: null,
    importePotenciaMemArs: null,
    importeAdicionalesMemArs: null,
    importeTransporteMemArs: null,
    importeOtrosCargosMemArs: null,
    importeNetoArs: null,
    importeImpuestosArs: null,
    valorEnergiaIntegralArsKwh: null,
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
      energiaRegistradaPuntaKwh: null,
      energiaRegistradaRestoKwh: null,
      energiaRegistradaValleKwh: null,
      energiaRegistradaTotalKwh: null,
      energiaReactivaPuntaKvarh: null,
      energiaReactivaRestoKvarh: null,
      energiaReactivaValleKvarh: null,
    })
  })

  it('conserva el Nº de factura de cada documento; sin documento de un tipo, su Nº es null (T1)', () => {
    const combinado = agruparFacturasPorPeriodo([documentoPotencia(), documentoEnergia()])
    expect(combinado[0]).toMatchObject({
      numeroFacturaPotencia: '0000-00000001',
      numeroFacturaEnergia: 'CAM-SINTETICA-1',
    })

    const soloEnergia = agruparFacturasPorPeriodo([documentoEnergia({ periodo: '2026-09' })])
    expect(soloEnergia[0]!.numeroFacturaPotencia).toBeNull()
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

  it('registrada (potencia) y facturada (energía) del mismo período no se mezclan ni se suman (T2)', () => {
    const [periodo] = agruparFacturasPorPeriodo([
      documentoPotencia({ energiaRegistradaTotalKwh: 315810, energiaRegistradaPuntaKwh: 68310 }),
      documentoEnergia({ energiaFacturadaKwh: 300000 }),
    ])
    expect(periodo!.energiaRegistradaTotalKwh).toBe(315810)
    expect(periodo!.energiaRegistradaPuntaKwh).toBe(68310)
    expect(periodo!.energiaFacturadaKwh).toBe(300000)
  })

  it('solo potencia con registrada: la facturada y la activa por franja quedan en null (T3)', () => {
    const [periodo] = agruparFacturasPorPeriodo([
      documentoPotencia({
        energiaRegistradaPuntaKwh: 68310,
        energiaRegistradaRestoKwh: 187506,
        energiaRegistradaValleKwh: 59994,
        energiaRegistradaTotalKwh: 315810,
        energiaReactivaPuntaKvarh: 29538,
        energiaReactivaRestoKvarh: 83304,
        energiaReactivaValleKvarh: 23202,
      }),
    ])
    expect(periodo!.energiaRegistradaTotalKwh).toBe(315810)
    expect(periodo!.energiaReactivaPuntaKvarh).toBe(29538)
    expect(periodo!.energiaFacturadaKwh).toBeNull()
    expect(periodo!.energiaActivaPuntaKwh).toBeNull()
    expect(periodo!.energiaActivaRestoKwh).toBeNull()
    expect(periodo!.energiaActivaValleKwh).toBeNull()
  })

  it('la registrada sale solo del documento de potencia, no del de energía (T4)', () => {
    const [periodo] = agruparFacturasPorPeriodo([
      documentoEnergia({ energiaRegistradaTotalKwh: 999, energiaReactivaPuntaKvarh: 1 }),
    ])
    expect(periodo!.energiaRegistradaTotalKwh).toBeNull()
    expect(periodo!.energiaReactivaPuntaKvarh).toBeNull()
  })

  it('mapea los 8 campos regulatorios del MEM desde el documento de energía (T3)', () => {
    const energiaMem = documentoEnergia({
      potenciaAdquiridaMemKw: 1089.0,
      importePotenciaMemArs: 3079473.0,
      importeAdicionalesMemArs: 14419642.0,
      importeTransporteMemArs: 1785216.0,
      importeOtrosCargosMemArs: 417330.26,
      importeNetoArs: 22551140.0,
      importeImpuestosArs: 6981130.32,
      valorEnergiaIntegralArsKwh: 74.93,
    })
    const [periodo] = agruparFacturasPorPeriodo([documentoPotencia(), energiaMem])
    expect(periodo!.potenciaAdquiridaMemKw).toBe(1089.0)
    expect(periodo!.importePotenciaMemArs).toBe(3079473.0)
    expect(periodo!.importeAdicionalesMemArs).toBe(14419642.0)
    expect(periodo!.importeTransporteMemArs).toBe(1785216.0)
    expect(periodo!.importeOtrosCargosMemArs).toBe(417330.26)
    expect(periodo!.importeNetoArs).toBe(22551140.0)
    expect(periodo!.importeImpuestosArs).toBe(6981130.32)
    expect(periodo!.valorEnergiaIntegralArsKwh).toBe(74.93)
  })

  it('si solo hay documento de potencia, los campos del MEM quedan en null (T4)', () => {
    const [periodo] = agruparFacturasPorPeriodo([documentoPotencia()])
    expect(periodo!.potenciaAdquiridaMemKw).toBeNull()
    expect(periodo!.importePotenciaMemArs).toBeNull()
    expect(periodo!.importeAdicionalesMemArs).toBeNull()
    expect(periodo!.importeTransporteMemArs).toBeNull()
    expect(periodo!.importeOtrosCargosMemArs).toBeNull()
    expect(periodo!.importeNetoArs).toBeNull()
    expect(periodo!.importeImpuestosArs).toBeNull()
    expect(periodo!.valorEnergiaIntegralArsKwh).toBeNull()
  })
})
