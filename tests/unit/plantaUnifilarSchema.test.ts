import { describe, expect, it } from 'vitest'

import {
  AgregadoPorFaseSchema,
  CompensacionHistoricaSchema,
  EnergiaAgregadaNodoSchema,
  NodoResumenSchema,
  PlantaUnifilarSchema,
} from '@/core/schemas/plantaUnifilar'

describe('schemas Zod — PlantaUnifilarSchema', () => {
  it('acepta el payload real observado contra el backend (planta Casa)', () => {
    const payload = {
      planta_id: '00000000-0000-4000-8000-000000000002',
      nombre_planta: 'Casa',
      nodos: [
        {
          id: 'node-acometida-hogar',
          parent_id: null,
          nombre: 'Medidor Principal Hogar',
          tipo: 'acometida',
          device_id: '00000000-0000-4000-8000-000000000003',
          es_virtual: false,
          // Campos extra del payload real que el schema no declara — deben ignorarse sin error.
          tension_nominal_V: 220.0,
          capacidad_nominal_kVA: null,
          potencia_nominal_kw: 5.5,
          uso_significativo: false,
          categoria_uso: 'ILUMINACION',
          variable_relevante: null,
          orden: 0,
        },
      ],
    }

    const resultado = PlantaUnifilarSchema.safeParse(payload)
    expect(resultado.success).toBe(true)
    if (resultado.success) {
      expect(resultado.data.nodos[0]?.nombre).toBe('Medidor Principal Hogar')
      expect(resultado.data.nodos[0]?.es_virtual).toBe(false)
    }
  })

  it('acepta un nodo virtual (sin device_id) que agrega a sus hijos', () => {
    const payload = {
      planta_id: 'planta-durax',
      nombre_planta: 'Vajillas Durax S.A.',
      nodos: [
        {
          id: 'node-durax-acometida-mt',
          parent_id: null,
          nombre: 'Acometida MT',
          tipo: 'acometida',
          device_id: null,
          es_virtual: true,
          orden: 0,
        },
        {
          id: 'node-durax-trifasico-1',
          parent_id: 'node-durax-acometida-mt',
          nombre: 'Trafo Usina',
          tipo: 'transformador',
          device_id: '51048a93-f1f3-4283-a708-24cbd39c7192',
          es_virtual: false,
          orden: 1,
        },
      ],
    }

    const resultado = PlantaUnifilarSchema.safeParse(payload)
    expect(resultado.success).toBe(true)
  })

  it('valida el contrato completo de NodoUnifilarDTO v2 (coordenadas, metadatos_placa, interruptor, es_pasante)', () => {
    const payloadV2 = {
      planta_id: '00000000-0000-4000-8000-000000000004',
      nombre_planta: 'Vajillas Durax S.A.',
      topologia_valida: true,
      nodos: [
        {
          id: 'node-durax-acometida-mt',
          parent_id: null,
          nombre: 'Acometida MT',
          tipo: 'acometida',
          device_id: null,
          es_virtual: true,
          es_pasante: false,
          tension_nominal_V: 13200.0,
          nivel_tension: 'MT',
          orden: 0,
          coordenadas: {
            x: 250.0,
            y: 50.0,
            ancho: 300.0,
            orientacion: 'horizontal',
          },
          metadatos_placa: {
            tension_nominal_v: 13200.0,
            categoria_tarifaria: 'T3-MT',
            frecuencia_hz: 50.0,
          },
          interruptor_cabecera: {
            tag: 'QM-01',
            tipo: 'SECCIONADOR_MT',
            in_a: null,
            icu_ka: null,
            estado: 'cerrado',
          },
        },
        {
          id: 'node-durax-trifasico-1',
          parent_id: 'node-durax-acometida-mt',
          nombre: 'Transformación Usina (2 trafos en paralelo)',
          tipo: 'transformador',
          device_id: null,
          es_virtual: true,
          es_pasante: true,
          tension_nominal_V: 380.0,
          nivel_tension: 'BT',
          orden: 1,
          coordenadas: {
            x: 150.0,
            y: 150.0,
            ancho: null,
            orientacion: null,
          },
          metadatos_placa: {
            potencia_nominal_kva: 1000.0,
            relacion_tension_kv: '13.2 / 0.4 kV',
            vsc_porcentaje: 4.0,
            grupo_conexion: 'Dyn11',
            frecuencia_hz: 50.0,
          },
          interruptor_cabecera: null,
        },
        {
          id: 'node-durax-tgbt-usina',
          parent_id: 'node-durax-trifasico-1',
          nombre: 'TGBT Usina',
          tipo: 'tgbt',
          device_id: '51048a93-f1f3-4283-a708-24cbd39c7192',
          es_virtual: false,
          es_pasante: false,
          tension_nominal_V: 380.0,
          nivel_tension: 'BT',
          uso_significativo: true,
          categoria_uso: 'FUERZA_MOTRIZ',
          orden: 1,
          coordenadas: {
            x: 150.0,
            y: 250.0,
            ancho: 160.0,
            orientacion: 'horizontal',
          },
          metadatos_placa: {
            trafo_asociado_kva: 1000.0,
            corriente_barra_a: 1600.0,
            icw_ka: 50.0,
            proteccion_in_a: 1600.0,
            frecuencia_hz: 50.0,
          },
          interruptor_cabecera: {
            tag: 'Q0-USINA',
            tipo: 'ACB',
            in_a: 1600.0,
            icu_ka: 65.0,
            estado: 'cerrado',
          },
        },
      ],
    }

    const resultado = PlantaUnifilarSchema.safeParse(payloadV2)
    expect(resultado.success).toBe(true)
    if (resultado.success) {
      expect(resultado.data.nodos[1]?.es_pasante).toBe(true)
      expect(resultado.data.nodos[0]?.coordenadas?.x).toBe(250)
      expect(resultado.data.nodos[2]?.interruptor_cabecera?.tag).toBe('Q0-USINA')
    }
  })

  it('rechaza un nodo sin nombre o sin id', () => {
    const invalido = {
      planta_id: 'p1',
      nombre_planta: 'P1',
      nodos: [{ parent_id: null, tipo: 'acometida', device_id: null, es_virtual: true, orden: 0 }],
    }
    expect(PlantaUnifilarSchema.safeParse(invalido).success).toBe(false)
  })
})

describe('schemas Zod — NodoResumen y tensiones compuestas', () => {
  const faseAgregada = {
    voltage_V: 7808.8,
    current_A: 12.3,
    net_active_power_W: 150000,
    net_reactive_power_VAR: -8200,
    net_apparent_power_VA: 150224,
    power_factor: 0.998,
    desbalance_tension_pct: 0.45,
  }

  const nodoResumenBase = {
    planta_id: 'planta-1',
    nodo_id: 'node-durax-acometida-mt',
    es_virtual: true,
    dispositivos_ids: ['dev-1', 'dev-2'],
    potencia_activa_total_w: 15234,
    potencia_reactiva_total_var: -820,
    potencia_aparente_total_va: 15256,
    factor_desplazamiento_total: 0.998,
    dispositivos_sin_dato: [],
  }

  it('parsea tension_linea_rs_V / st_V / tr_V en agregado_por_fase', () => {
    const payload = {
      fase_r: faseAgregada,
      fase_s: faseAgregada,
      fase_t: faseAgregada,
      tension_linea_rs_V: 13525.2,
      tension_linea_st_V: 13490.0,
      tension_linea_tr_V: 13510.0,
    }

    const resultado = AgregadoPorFaseSchema.safeParse(payload)
    expect(resultado.success).toBe(true)
    if (resultado.success) {
      expect(resultado.data.tension_linea_rs_V).toBe(13525.2)
      expect(resultado.data.tension_linea_st_V).toBe(13490.0)
      expect(resultado.data.tension_linea_tr_V).toBe(13510.0)
    }
  })

  it('parsea magnitud_tension_canonica LINEA en NodoResumen', () => {
    const payload = {
      ...nodoResumenBase,
      nivel_tension: 'MT',
      tension_nominal_V: 13200,
      tension_nominal_fase_V: 7621.02,
      magnitud_tension_canonica: 'LINEA',
      agregado_por_fase: {
        fase_r: faseAgregada,
        fase_s: faseAgregada,
        fase_t: faseAgregada,
        tension_linea_rs_V: 13525.2,
      },
    }

    const resultado = NodoResumenSchema.safeParse(payload)
    expect(resultado.success).toBe(true)
    if (resultado.success) {
      expect(resultado.data.magnitud_tension_canonica).toBe('LINEA')
    }
  })

  it('rechaza magnitud_tension_canonica con un valor fuera del enum', () => {
    const payload: unknown = { ...nodoResumenBase, magnitud_tension_canonica: 'FOO' }
    expect(NodoResumenSchema.safeParse(payload).success).toBe(false)
  })

  it('tolera la ausencia de magnitud_tension_canonica y de tension_linea_*', () => {
    const resultado = NodoResumenSchema.safeParse(nodoResumenBase)
    expect(resultado.success).toBe(true)
    if (resultado.success) {
      expect(resultado.data.magnitud_tension_canonica).toBeUndefined()
    }
  })
})

describe('schemas Zod — CompensacionHistoricaSchema', () => {
  it('parsea correctamente un caso de sobrecompensacion_sostenida (Q_max <= 0)', () => {
    const payload = {
      periodo_dias: 30,
      fecha_calculo: '2026-10-01T12:00:00Z',
      potencia_reactiva_promedio_kvar: -15.2,
      potencia_reactiva_max_kvar: -2.0,
      potencia_reactiva_min_kvar: -35.0,
      factor_potencia_promedio: 0.91,
      banco_recomendado: null,
      sobrecompensacion_sostenida: true,
    }

    const resultado = CompensacionHistoricaSchema.safeParse(payload)
    expect(resultado.success).toBe(true)
    if (resultado.success) {
      expect(resultado.data.periodo_dias).toBe(30)
      expect(resultado.data.sobrecompensacion_sostenida).toBe(true)
      expect(resultado.data.banco_recomendado).toBeNull()
    }
  })

  it('parsea caso inductivo normal con banco_recomendado y sobrecompensacion_sostenida false', () => {
    const payload = {
      periodo_dias: 30,
      fecha_calculo: '2026-10-01T12:00:00Z',
      potencia_reactiva_promedio_kvar: 42.5,
      potencia_reactiva_max_kvar: 85.0,
      potencia_reactiva_min_kvar: 12.0,
      factor_potencia_promedio: 0.88,
      banco_recomendado: {
        tipo: 'banco',
        potencia_kvar: 50.0,
        tension_instalacion_v: 13200.0,
        justificacion: 'Compensación estimada para alcanzar FP 0.96 con Q_max=85.0 kVAr',
      },
      sobrecompensacion_sostenida: false,
    }

    const resultado = CompensacionHistoricaSchema.safeParse(payload)
    expect(resultado.success).toBe(true)
    if (resultado.success) {
      expect(resultado.data.sobrecompensacion_sostenida).toBe(false)
      expect(resultado.data.banco_recomendado?.potencia_kvar).toBe(50.0)
    }
  })

  it('asigna por defecto false a sobrecompensacion_sostenida si el backend no lo envía', () => {
    const payload = {
      periodo_dias: 7,
      fecha_calculo: '2026-10-01T12:00:00Z',
      potencia_reactiva_promedio_kvar: 20.0,
      potencia_reactiva_max_kvar: 40.0,
      potencia_reactiva_min_kvar: 5.0,
      factor_potencia_promedio: 0.92,
      banco_recomendado: null,
    }

    const resultado = CompensacionHistoricaSchema.safeParse(payload)
    expect(resultado.success).toBe(true)
    if (resultado.success) {
      expect(resultado.data.sobrecompensacion_sostenida).toBe(false)
    }
  })

  it('parsea correctamente la tríada completa de potencia contratada y adquirida en NodoResumenSchema', () => {
    const payload = {
      planta_id: 'planta-1',
      nodo_id: 'nodo-acometida',
      es_virtual: false,
      dispositivos_ids: ['dev-1'],
      potencia_activa_total_w: 150000,
      potencia_reactiva_total_var: 50000,
      potencia_aparente_total_va: 158000,
      factor_desplazamiento_total: 0.95,
      dispositivos_sin_dato: [],
      potencia_contratada_punta_kw: 250.0,
      potencia_contratada_fuera_punta_kw: 300.0,
      potencia_adquirida_punta_en_curso_kw: 210.5,
      potencia_adquirida_fuera_punta_en_curso_kw: 280.0,
      ultima_potencia_adquirida_punta_kw: 240.0,
      ultima_potencia_adquirida_fuera_punta_kw: 295.0,
    }

    const resultado = NodoResumenSchema.safeParse(payload)
    expect(resultado.success).toBe(true)
    if (resultado.success) {
      expect(resultado.data.potencia_contratada_punta_kw).toBe(250.0)
      expect(resultado.data.potencia_contratada_fuera_punta_kw).toBe(300.0)
      expect(resultado.data.potencia_adquirida_punta_en_curso_kw).toBe(210.5)
      expect(resultado.data.potencia_adquirida_fuera_punta_en_curso_kw).toBe(280.0)
      expect(resultado.data.ultima_potencia_adquirida_punta_kw).toBe(240.0)
      expect(resultado.data.ultima_potencia_adquirida_fuera_punta_kw).toBe(295.0)
    }
  })

  it('permite valores null o ausentes en los campos de la tríada (retrocompatibilidad)', () => {
    const payload = {
      planta_id: 'planta-1',
      nodo_id: 'nodo-seccional',
      es_virtual: false,
      dispositivos_ids: ['dev-2'],
      potencia_activa_total_w: 50000,
      potencia_reactiva_total_var: 10000,
      potencia_aparente_total_va: 51000,
      factor_desplazamiento_total: 0.98,
      dispositivos_sin_dato: [],
    }

    const resultado = NodoResumenSchema.safeParse(payload)
    expect(resultado.success).toBe(true)
    if (resultado.success) {
      expect(resultado.data.potencia_contratada_punta_kw).toBeUndefined()
      expect(resultado.data.potencia_adquirida_punta_en_curso_kw).toBeUndefined()
    }
  })
})

describe('schemas Zod — NodoUnifilarSchema.potencia_nominal_kw', () => {
  const nodoBase = {
    id: 'node-carga',
    parent_id: null,
    nombre: 'Compresor',
    tipo: 'carga',
    device_id: null,
    es_virtual: true,
    orden: 0,
  }

  it('conserva potencia_nominal_kw cuando el backend la envía', () => {
    const nodo = PlantaUnifilarSchema.parse({
      planta_id: 'p',
      nombre_planta: 'Planta',
      nodos: [{ ...nodoBase, potencia_nominal_kw: 55 }],
    }).nodos[0]
    expect(nodo?.potencia_nominal_kw).toBe(55)
  })

  it('acepta el campo ausente (opcional)', () => {
    const nodo = PlantaUnifilarSchema.parse({
      planta_id: 'p',
      nombre_planta: 'Planta',
      nodos: [nodoBase],
    }).nodos[0]
    expect(nodo?.potencia_nominal_kw).toBeUndefined()
  })
})

describe('schemas Zod — EnergiaAgregadaNodoSchema', () => {
  it('asigna periodos_sin_datos_previos por defecto en 0 y acepta valor explícito', () => {
    const parseadoDefault = EnergiaAgregadaNodoSchema.parse({
      periodo: '2026-09-01',
      energia_activa_neta_kwh: null,
    })
    expect(parseadoDefault.periodos_sin_datos_previos).toBe(0)

    const parseadoExplicito = EnergiaAgregadaNodoSchema.parse({
      periodo: '2026-09-01',
      energia_activa_neta_kwh: 12.5,
      periodos_sin_datos_previos: 4,
    })
    expect(parseadoExplicito.periodos_sin_datos_previos).toBe(4)
  })
})
