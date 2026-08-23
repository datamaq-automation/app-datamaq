import { describe, expect, it } from 'vitest'
import {
  AlimentadorUnifilarSchema,
  BancoCapacitoresInfoSchema,
  BarraTGBTInfoSchema,
  EstadoInterruptorSchema,
  InterruptorCabeceraInfoSchema,
  ModoVisualizacionUnifilarSchema,
  TopologiaUnifilarSchema,
  TrafoInfoSchema,
} from '@/core/schemas/unifilar'

describe('core/schemas/unifilar', () => {
  it('valida estados de interruptores y modos de visualización', () => {
    expect(EstadoInterruptorSchema.parse('cerrado')).toBe('cerrado')
    expect(EstadoInterruptorSchema.parse('abierto')).toBe('abierto')
    expect(EstadoInterruptorSchema.parse('trip')).toBe('trip')
    expect(() => EstadoInterruptorSchema.parse('invalido')).toThrow()

    expect(ModoVisualizacionUnifilarSchema.parse('potencia')).toBe('potencia')
    expect(ModoVisualizacionUnifilarSchema.parse('calidad')).toBe('calidad')
    expect(ModoVisualizacionUnifilarSchema.parse('esquematico')).toBe('esquematico')
    expect(() => ModoVisualizacionUnifilarSchema.parse('otro')).toThrow()
  })

  it('valida datos de transformador y barra TGBT', () => {
    const trafoValido = {
      tag: 'TR-01',
      potencia_kVA: 1000,
      tension_primaria_V: 13200,
      tension_secundaria_V: 400,
      grupo_conexion: 'Dyn11',
      ucc_porcentaje: 4.0,
      regimen_neutro: 'TN-S',
    }
    expect(TrafoInfoSchema.parse(trafoValido)).toEqual(trafoValido)

    const barraValida = {
      tag: 'TGBT-PPAL',
      tension_nominal_V: 380,
      corriente_barra_A: 1600,
      icw_kA: 50,
      frecuencia_hz: 50,
      fases: '3F + N + PE',
    }
    expect(BarraTGBTInfoSchema.parse(barraValida)).toEqual(barraValida)
  })

  it('valida interruptor de cabecera y banco de capacitores', () => {
    const interruptorValido = {
      tag: 'Q0',
      tipo: 'ACB Bastidor Abierto',
      in_A: 1600,
      icu_kA: 50,
      estado: 'cerrado' as const,
    }
    expect(InterruptorCabeceraInfoSchema.parse(interruptorValido)).toEqual(interruptorValido)

    const capacitorValido = {
      tag: 'Q-CAP',
      potencia_kvar: 150,
      reactancia_desintonia_hz: 189,
      in_A: 216,
      estado_interruptor: 'cerrado' as const,
    }
    expect(BancoCapacitoresInfoSchema.parse(capacitorValido)).toEqual(capacitorValido)
  })

  it('valida alimentadores y topología completa de planta', () => {
    const alimValido = {
      id: 'alim-01',
      tag: 'Q01',
      nombre: 'TS-PROD',
      tipo: 'seccional' as const,
      device_uid: 'aa:bb:cc:dd:ee:ff',
      estado_interruptor: 'cerrado' as const,
      calibre_in_A: 400,
      poder_corte_icu_kA: 36,
      ratio_tc: '400/5A',
      cable: '3x(1x185)+95 mm² Cu XLPE',
      longitud_estimada_m: 45,
      destino: 'Tablero Seccional Producción',
      orden: 1,
    }
    expect(AlimentadorUnifilarSchema.parse(alimValido)).toEqual(alimValido)

    const topologiaValida = {
      planta_id: 'planta-01',
      nombre_planta: 'Planta Garín',
      tension_mt_V: 13200,
      frecuencia_hz: 50,
      trafo: {
        tag: 'TR-01',
        potencia_kVA: 1000,
        tension_primaria_V: 13200,
        tension_secundaria_V: 400,
        grupo_conexion: 'Dyn11',
        ucc_porcentaje: 4.0,
        regimen_neutro: 'TN-S',
      },
      tgbt: {
        tag: 'TGBT-PPAL',
        tension_nominal_V: 380,
        corriente_barra_A: 1600,
        icw_kA: 50,
        frecuencia_hz: 50,
        fases: '3F + N + PE',
      },
      interruptor_general: {
        tag: 'Q0',
        tipo: 'ACB',
        in_A: 1600,
        icu_kA: 50,
        estado: 'cerrado' as const,
      },
      banco_capacitores: {
        tag: 'Q-CAP',
        potencia_kvar: 150,
        reactancia_desintonia_hz: 189,
        in_A: 216,
        estado_interruptor: 'cerrado' as const,
      },
      alimentadores: [alimValido],
    }

    expect(TopologiaUnifilarSchema.parse(topologiaValida)).toEqual(topologiaValida)
  })
})
