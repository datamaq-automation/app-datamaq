import { describe, expect, it } from 'vitest'

import {
  AnalisisConsumoSchema,
  AtribucionConsumoSchema,
  CargaCreateSchema,
  CargaSchema,
  CargaUpdateSchema,
  CategoriaCargaSchema,
  CorregirIntervaloSchema,
  FirmaCargaSchema,
  IntervaloActividadSchema,
  ItemAtribucionSchema,
  NaturalezaElectricaSchema,
  PatronOperacionSchema,
} from '@/core/schemas/cargas'

describe('schemas Zod — Desagregación de Cargas (NILM)', () => {
  const fechaMock = '2026-09-06T12:00:00Z'

  const firmaValida = {
    potencia_w: 120.0,
    dispersion_w: 15.0,
    potencia_reactiva_var: 90.0,
    factor_potencia: 0.8,
    duracion_encendido_s: 1800.0,
    duracion_encendido_mad_s: 120.0,
    duracion_apagado_s: 2400.0,
    pico_arranque_w: 850.0,
    origen: 'CHAPA',
    muestras: 42,
    medida_en: fechaMock,
    es_resistiva: false,
    esta_completa: true,
  }

  const cargaValida = {
    id: 'carga-uuid-1',
    dispositivo_id: 'dev-1',
    nombre: 'Heladera con Freezer',
    categoria: 'REFRIGERACION',
    naturaleza_electrica: 'MOTOR',
    patron_operacion: 'CICLICO_TERMOSTATICO',
    potencia_nominal_w: 150.0,
    potencia_esperada_w: 120.0,
    firma: firmaValida,
    esta_caracterizada: true,
    activa: true,
    creado_en: fechaMock,
    actualizado_en: fechaMock,
  }

  it('valida enums de dominio correctamente', () => {
    expect(CategoriaCargaSchema.safeParse('REFRIGERACION').success).toBe(true)
    expect(CategoriaCargaSchema.safeParse('COCCION').success).toBe(true)
    expect(CategoriaCargaSchema.safeParse('CALENTAMIENTO_AGUA').success).toBe(true)
    expect(CategoriaCargaSchema.safeParse('OTROS').success).toBe(true)
    expect(CategoriaCargaSchema.safeParse('CATEGORIA_INVENTADA').success).toBe(false)

    expect(NaturalezaElectricaSchema.safeParse('RESISTIVA').success).toBe(true)
    expect(NaturalezaElectricaSchema.safeParse('MOTOR').success).toBe(true)
    expect(NaturalezaElectricaSchema.safeParse('MIXTA').success).toBe(true)

    expect(PatronOperacionSchema.safeParse('CICLICO_TERMOSTATICO').success).toBe(true)
    expect(PatronOperacionSchema.safeParse('INDETERMINADO').success).toBe(true)
  })

  it('FirmaCargaSchema valida objeto con campos opcionales y defaults', () => {
    const res = FirmaCargaSchema.parse(firmaValida)
    expect(res.potencia_w).toBe(120.0)
    expect(res.factor_potencia).toBe(0.8)

    // Firma mínima
    const firmaMinima = { potencia_w: 2000.0 }
    const resMinima = FirmaCargaSchema.parse(firmaMinima)
    expect(resMinima.potencia_w).toBe(2000.0)
    expect(resMinima.potencia_reactiva_var).toBeNull()
    expect(resMinima.esta_completa).toBe(false)
  })

  it('CargaSchema acepta payload completo de backend', () => {
    const parsed = CargaSchema.parse(cargaValida)
    expect(parsed.id).toBe('carga-uuid-1')
    expect(parsed.nombre).toBe('Heladera con Freezer')
    expect(parsed.categoria).toBe('REFRIGERACION')
    expect(parsed.firma?.potencia_w).toBe(120.0)
  })

  it('CargaSchema acepta firma nula y potencias nulas', () => {
    const cargaSinFirma = {
      ...cargaValida,
      potencia_nominal_w: null,
      potencia_esperada_w: null,
      firma: null,
      esta_caracterizada: false,
    }
    const parsed = CargaSchema.parse(cargaSinFirma)
    expect(parsed.firma).toBeNull()
    expect(parsed.esta_caracterizada).toBe(false)
  })

  it('CargaCreateSchema y CargaUpdateSchema validan DTOs de mutación', () => {
    const createDto = {
      dispositivo_id: 'dev-1',
      nombre: 'Pava eléctrica',
      categoria: 'COCCION',
      naturaleza_electrica: 'RESISTIVA',
      potencia_nominal_w: 1850.0,
    }
    expect(CargaCreateSchema.parse(createDto)).toEqual(createDto)

    const updateDto = {
      nombre: 'Pava 2000W',
      activa: false,
    }
    expect(CargaUpdateSchema.parse(updateDto)).toEqual(updateDto)
  })

  it('AtribucionConsumoSchema valida reparto y residual honesto', () => {
    const item1 = {
      carga_id: 'carga-uuid-1',
      nombre: 'Heladera con Freezer',
      energia_kwh: 14.5,
      porcentaje: 36.25,
      intervalos: 48,
      confianza_media: 0.92,
    }
    expect(ItemAtribucionSchema.parse(item1)).toEqual(item1)

    const atribucion = {
      dispositivo_id: 'dev-1',
      desde: '2026-08-30T00:00:00Z',
      hasta: '2026-09-06T00:00:00Z',
      energia_total_kwh: 40.0,
      energia_atribuida_kwh: 25.0,
      residual_kwh: 15.0,
      residual_porcentaje: 37.5,
      items: [item1],
      calidad_suficiente: true,
      advertencia: null,
    }

    const parsed = AtribucionConsumoSchema.parse(atribucion)
    expect(parsed.residual_kwh).toBe(15.0)
    expect(parsed.items).toHaveLength(1)
    expect(parsed.calidad_suficiente).toBe(true)
  })

  it('AnalisisConsumoSchema valida respuesta del batch determinista', () => {
    const analisis = {
      dispositivo_id: 'dev-1',
      desde: '2026-08-30T00:00:00Z',
      hasta: '2026-09-06T00:00:00Z',
      cantidad_lecturas: 2016,
      umbral_escalon_W: 50.0,
      episodios_detectados: 120,
      intervalos_escritos: 120,
      atribuidos: 95,
      no_atribuidos: 25,
      cargas_con_firma: 6,
      advertencia_cadencia: null,
    }
    const parsed = AnalisisConsumoSchema.parse(analisis)
    expect(parsed.episodios_detectados).toBe(120)
    expect(parsed.atribuidos).toBe(95)
  })

  it('IntervaloActividadSchema valida eventos e incluye notas y sugerencia determinista', () => {
    const intervalo = {
      id: 42,
      dispositivo_id: 'dev-1',
      carga_id: null,
      inicio_at: '2026-09-06T10:00:00Z',
      fin_at: '2026-09-06T10:30:00Z',
      duracion_segundos: 1800.0,
      potencia_media_W: 135.0,
      delta_reactiva_VAR: 85.0,
      energia_kwh: 0.0675,
      confianza: 0.88,
      origen: 'REGLA',
      esta_atribuido: false,
      corregido_por_usuario_id: null,
      corregido_at: null,
      notas: 'Sugerido por regla: Heladera (88%) - Delta P: 135 W, Q: 85 VAr',
    }

    const parsed = IntervaloActividadSchema.parse(intervalo)
    expect(parsed.id).toBe(42)
    expect(parsed.esta_atribuido).toBe(false)
    expect(parsed.notas).toContain('Sugerido por regla')
  })

  it('CorregirIntervaloSchema valida payload de corrección humana', () => {
    expect(
      CorregirIntervaloSchema.parse({
        carga_id: 'carga-uuid-1',
        notas: 'Confirmado por operador en inspección visual',
      }),
    ).toEqual({
      carga_id: 'carga-uuid-1',
      notas: 'Confirmado por operador en inspección visual',
    })

    // Desatribución explícita
    expect(
      CorregirIntervaloSchema.parse({
        carga_id: null,
        notas: 'Falso positivo',
      }),
    ).toEqual({
      carga_id: null,
      notas: 'Falso positivo',
    })
  })
})
