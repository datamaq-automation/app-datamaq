import { describe, expect, it } from 'vitest'

import { PlantaUnifilarSchema } from '@/core/schemas/plantaUnifilar'

describe('schemas Zod — PlantaUnifilarSchema', () => {
  it('acepta el payload real observado contra el backend (planta Casa)', () => {
    const payload = {
      planta_id: '00000000-0000-4000-8000-000000000002',
      nombre_planta: 'Casa',
      nodos: [
        {
          id: 'nodo-acometida-hogar',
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
          id: 'nodo-durax-acometida-mt',
          parent_id: null,
          nombre: 'Acometida MT',
          tipo: 'acometida',
          device_id: null,
          es_virtual: true,
          orden: 0,
        },
        {
          id: 'nodo-durax-trifasico-1',
          parent_id: 'nodo-durax-acometida-mt',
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
          id: 'nodo-durax-acometida-mt',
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
          id: 'nodo-durax-trifasico-1',
          parent_id: 'nodo-durax-acometida-mt',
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
          id: 'nodo-durax-tgbt-usina',
          parent_id: 'nodo-durax-trifasico-1',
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
