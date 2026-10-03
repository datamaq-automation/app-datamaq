import { describe, it, expect } from 'vitest'
import { NotificadorEstadoSchema, alarmaDiagnostico } from '@/core/schemas/notificadorSchema'

describe('NotificadorEstadoSchema', () => {
  it('parsea un estado válido de alarma', () => {
    const data = {
      alarmaActiva: true,
      potenciaAdquiridaW: 5000,
      potenciaContratadaW: 10000,
      porcentajeUso: 50,
      ultimoEvento: new Date().toISOString(),
    }
    const resultado = NotificadorEstadoSchema.parse(data)
    expect(resultado.alarmaActiva).toBe(true)
    expect(resultado.potenciaAdquiridaW).toBe(5000)
  })

  it('rechaza porcentaje de uso negativo', () => {
    const data = {
      alarmaActiva: false,
      potenciaAdquiridaW: 5000,
      potenciaContratadaW: 10000,
      porcentajeUso: -5,
      ultimoEvento: new Date().toISOString(),
    }
    expect(() => NotificadorEstadoSchema.parse(data)).toThrow()
  })

  it('rechaza potencia adquirida cero o negativa', () => {
    const data = {
      alarmaActiva: false,
      potenciaAdquiridaW: 0,
      potenciaContratadaW: 10000,
      porcentajeUso: 50,
      ultimoEvento: new Date().toISOString(),
    }
    expect(() => NotificadorEstadoSchema.parse(data)).toThrow()
  })
})

describe('alarmaDiagnostico', () => {
  it('retorna DISPARADO cuando alarmaActiva es true', () => {
    const estado = {
      alarmaActiva: true,
      potenciaAdquiridaW: 9000,
      potenciaContratadaW: 10000,
      porcentajeUso: 90,
      ultimoEvento: new Date(),
    }
    expect(alarmaDiagnostico(estado)).toBe('DISPARADO')
  })

  it('retorna ARMADO cuando porcentajeUso > 85 pero alarmaActiva es false', () => {
    const estado = {
      alarmaActiva: false,
      potenciaAdquiridaW: 8600,
      potenciaContratadaW: 10000,
      porcentajeUso: 86,
      ultimoEvento: new Date(),
    }
    expect(alarmaDiagnostico(estado)).toBe('ARMADO')
  })

  it('retorna DESACTIVADO cuando porcentajeUso <= 85', () => {
    const estado = {
      alarmaActiva: false,
      potenciaAdquiridaW: 5000,
      potenciaContratadaW: 10000,
      porcentajeUso: 50,
      ultimoEvento: new Date(),
    }
    expect(alarmaDiagnostico(estado)).toBe('DESACTIVADO')
  })
})
