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

  it('rechaza un nodo sin nombre o sin id', () => {
    const invalido = {
      planta_id: 'p1',
      nombre_planta: 'P1',
      nodos: [{ parent_id: null, tipo: 'acometida', device_id: null, es_virtual: true, orden: 0 }],
    }
    expect(PlantaUnifilarSchema.safeParse(invalido).success).toBe(false)
  })
})
