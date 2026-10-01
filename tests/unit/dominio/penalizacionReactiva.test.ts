import { describe, expect, it } from 'vitest'

import type { AnaliticaCalidadEnergia } from '@/core/types/telemetria'
import {
  MUESTRAS_PARA_APAGAR,
  MUESTRAS_PARA_ENCENDER,
  analiticaDeTelemetria,
  estadoInicialPenalizacion,
  evaluarPenalizacion,
  type EstadoBannerPenalizacion,
} from '@/features/telemetria/dominio/penalizacionReactiva'

import { analiticaSinDatos, analiticaValida, lecturaInstantanea } from '../../fixtures'

/** Aplica la misma muestra `veces` veces sobre el estado dado. */
function aplicar(
  estado: EstadoBannerPenalizacion,
  analitica: AnaliticaCalidadEnergia | null,
  veces: number,
): EstadoBannerPenalizacion {
  let actual = estado
  for (let i = 0; i < veces; i += 1) actual = evaluarPenalizacion(actual, analitica)
  return actual
}

function estadoVisible(): EstadoBannerPenalizacion {
  return aplicar(estadoInicialPenalizacion(), analiticaValida, MUESTRAS_PARA_ENCENDER)
}

describe('features/telemetria/dominio/penalizacionReactiva', () => {
  it('parte apagado y sin datos', () => {
    const inicial = estadoInicialPenalizacion()
    expect(inicial.visible).toBe(false)
    expect(inicial.datos).toBeNull()
  })

  it('no enciende con una muestra positiva aislada', () => {
    const estado = aplicar(estadoInicialPenalizacion(), analiticaValida, 1)
    expect(estado.visible).toBe(false)
  })

  it('no enciende si las muestras positivas no son consecutivas', () => {
    let estado = aplicar(estadoInicialPenalizacion(), analiticaValida, MUESTRAS_PARA_ENCENDER - 1)
    estado = aplicar(estado, analiticaSinDatos, 1)
    estado = aplicar(estado, analiticaValida, MUESTRAS_PARA_ENCENDER - 1)
    expect(estado.visible).toBe(false)
  })

  it('enciende recién con MUESTRAS_PARA_ENCENDER positivas consecutivas', () => {
    const estado = estadoVisible()
    expect(estado.visible).toBe(true)
    expect(estado.datos).toEqual(analiticaValida)
  })

  it('no apaga por una muestra negativa aislada', () => {
    const estado = aplicar(estadoVisible(), analiticaSinDatos, 1)
    expect(estado.visible).toBe(true)
  })

  it('mantiene congelada la última analítica positiva mientras sigue visible', () => {
    const estado = aplicar(estadoVisible(), null, MUESTRAS_PARA_APAGAR - 1)
    expect(estado.visible).toBe(true)
    expect(estado.datos).toEqual(analiticaValida)
  })

  it('apaga y descarta los datos tras MUESTRAS_PARA_APAGAR negativas consecutivas', () => {
    const estado = aplicar(estadoVisible(), analiticaSinDatos, MUESTRAS_PARA_APAGAR)
    expect(estado.visible).toBe(false)
    expect(estado.datos).toBeNull()
  })

  it('el contador de apagado se reinicia con cualquier positiva intercalada', () => {
    let estado = aplicar(estadoVisible(), analiticaSinDatos, MUESTRAS_PARA_APAGAR - 1)
    estado = aplicar(estado, analiticaValida, 1)
    estado = aplicar(estado, analiticaSinDatos, MUESTRAS_PARA_APAGAR - 1)
    expect(estado.visible).toBe(true)
  })

  it('trata la ausencia de analítica (null) como muestra negativa', () => {
    const estado = aplicar(estadoInicialPenalizacion(), null, MUESTRAS_PARA_ENCENDER)
    expect(estado.visible).toBe(false)
  })

  it('trata como negativa una analítica que exige compensación pero sin monto estimado', () => {
    const sinMonto: AnaliticaCalidadEnergia = {
      ...analiticaValida,
      penalizacion_estimada_ars: null,
    }
    const estado = aplicar(estadoInicialPenalizacion(), sinMonto, MUESTRAS_PARA_ENCENDER)
    expect(estado.visible).toBe(false)
  })

  it('trata como negativa una analítica con razon_no_recomendacion presente', () => {
    const conRazon: AnaliticaCalidadEnergia = {
      ...analiticaValida,
      razon_no_recomendacion: 'FP superior a 0.95',
    }
    const estado = aplicar(estadoInicialPenalizacion(), conRazon, MUESTRAS_PARA_ENCENDER)
    expect(estado.visible).toBe(false)
  })

  it('actualiza los datos visibles cuando llega una analítica positiva más nueva', () => {
    const masNueva: AnaliticaCalidadEnergia = {
      ...analiticaValida,
      penalizacion_estimada_ars: 2000,
      banco_sugerido_kvar: 75,
    }
    const estado = aplicar(estadoVisible(), masNueva, 1)
    expect(estado.datos).toEqual(masNueva)
  })

  it('no muta el estado previo', () => {
    const previo = estadoInicialPenalizacion()
    evaluarPenalizacion(previo, analiticaValida)
    expect(previo).toEqual(estadoInicialPenalizacion())
  })
})

describe('analiticaDeTelemetria', () => {
  it('prioriza el bloque de nivel superior sobre el embebido en la instantánea', () => {
    const embebida: AnaliticaCalidadEnergia = { ...analiticaValida, penalizacion_estimada_ars: 1 }
    expect(
      analiticaDeTelemetria({
        device_id: 'dev-1',
        instantanea: { ...lecturaInstantanea, analitica: embebida },
        energia: null,
        analitica: analiticaValida,
      }),
    ).toEqual(analiticaValida)
  })

  it('cae al bloque embebido en la instantánea cuando no hay nivel superior', () => {
    expect(
      analiticaDeTelemetria({
        device_id: 'dev-1',
        instantanea: { ...lecturaInstantanea, analitica: analiticaValida },
        energia: null,
      }),
    ).toEqual(analiticaValida)
  })

  it('devuelve null sin telemetría o sin analítica', () => {
    expect(analiticaDeTelemetria(null)).toBeNull()
    expect(
      analiticaDeTelemetria({ device_id: 'dev-1', instantanea: lecturaInstantanea, energia: null }),
    ).toBeNull()
  })
})
