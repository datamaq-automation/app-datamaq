import { describe, expect, it } from 'vitest'

import {
  TOLERANCIA_BALANCE_ARS,
  validarBalanceContable,
} from '@/features/facturas/dominio/balanceContable'

describe('features/facturas/dominio/balanceContable', () => {
  it('identifica un balance perfectamente cuadrado (diferencia $0,00)', () => {
    const conceptos = {
      totalFacturado: 100000,
      cargosPotencia: 30000,
      cargosEnergia: 50000,
      recargoExceso: 5000,
      penalizacionReactiva: 5000,
      otrosImpuestos: 10000,
    }

    const resultado = validarBalanceContable(conceptos)

    expect(resultado.esCuadrado).toBe(true)
    expect(resultado.sumaConceptos).toBe(100000)
    expect(resultado.diferencia).toBe(0)
    expect(resultado.diferenciaAbsoluta).toBe(0)
  })

  it('acepta balances con centavos dentro de la tolerancia de $1,00 ARS', () => {
    const conceptos = {
      totalFacturado: 100000.75,
      cargosPotencia: 30000,
      cargosEnergia: 50000,
      recargoExceso: 5000,
      penalizacionReactiva: 5000,
      otrosImpuestos: 10000,
    }

    const resultado = validarBalanceContable(conceptos)

    expect(resultado.esCuadrado).toBe(true)
    expect(resultado.diferenciaAbsoluta).toBeCloseTo(0.75, 2)
    expect(resultado.diferenciaAbsoluta).toBeLessThanOrEqual(TOLERANCIA_BALANCE_ARS)
  })

  it('acepta un límite exacto de $1,00 ARS de diferencia', () => {
    const conceptos = {
      totalFacturado: 100001,
      cargosPotencia: 30000,
      cargosEnergia: 50000,
      recargoExceso: 5000,
      penalizacionReactiva: 5000,
      otrosImpuestos: 10000,
    }

    const resultado = validarBalanceContable(conceptos)

    expect(resultado.esCuadrado).toBe(true)
    expect(resultado.diferenciaAbsoluta).toBe(1.0)
  })

  it('rechaza balances con diferencia mayor a $1,00 ARS', () => {
    const conceptos = {
      totalFacturado: 100005,
      cargosPotencia: 30000,
      cargosEnergia: 50000,
      recargoExceso: 5000,
      penalizacionReactiva: 5000,
      otrosImpuestos: 10000,
    }

    const resultado = validarBalanceContable(conceptos)

    expect(resultado.esCuadrado).toBe(false)
    expect(resultado.sumaConceptos).toBe(100000)
    expect(resultado.diferencia).toBe(5)
    expect(resultado.diferenciaAbsoluta).toBe(5)
    expect(resultado.discrepanciaExacta).toBe(5)
  })

  it('rechaza balances cuando la suma de conceptos supera al total facturado por más de $1,00', () => {
    const conceptos = {
      totalFacturado: 99000,
      cargosPotencia: 30000,
      cargosEnergia: 50000,
      recargoExceso: 5000,
      penalizacionReactiva: 5000,
      otrosImpuestos: 10000,
    }

    const resultado = validarBalanceContable(conceptos)

    expect(resultado.esCuadrado).toBe(false)
    expect(resultado.diferencia).toBe(-1000)
    expect(resultado.diferenciaAbsoluta).toBe(1000)
  })

  it('trata valores no provistos o nulos como 0 de manera segura', () => {
    const resultado = validarBalanceContable({
      totalFacturado: 1000,
      cargosPotencia: 1000,
    })

    expect(resultado.esCuadrado).toBe(true)
    expect(resultado.sumaConceptos).toBe(1000)
    expect(resultado.diferencia).toBe(0)
  })
})
