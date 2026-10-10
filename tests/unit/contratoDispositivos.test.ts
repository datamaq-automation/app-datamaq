import { describe, expect, it } from 'vitest'

import { DispositivoSchema } from '@/core/schemas/dispositivo'

// Forma de `DispositivoResponseDTO` (datamaq-telemetry, src/application/dtos/dispositivo_dto.py),
// que es lo que devuelve GET /api/v1/dispositivos. Se arma desde los campos del DTO, no desde un
// fixture a mano: si el backend agrega o cambia un campo, este test es el que lo avisa.
function dispositivoDelBackend(sobrescribir: Record<string, unknown> = {}) {
  return {
    id: 'a1b2c3d4-0000-4000-8000-000000000001',
    device_uid: 'AA:BB:CC:DD:EE:FF',
    nombre: 'Medidor frontera',
    modelo: 'SmartPlus',
    planta_id: 'planta-1',
    area_id: null,
    nodo_unifilar_id: 'node-acometida',
    numero_serie: null,
    version_hw: null,
    version_fw: null,
    ubicacion_tag: null,
    esta_activo: true,
    tipo_instalacion: 'CONSUMO',
    fases_con_ti: 'R,S,T',
    ct_fases_invertidas: '',
    correccion_angular_fases: '',
    categoria_tarifaria: 'T2',
    penalizacion_reactiva_aplica: true,
    invertido: false,
    orden_fases: null,
    estado: 'activo',
    visto_por_ultima_vez: null,
    creado_en: '2026-09-01T00:00:00Z',
    actualizado_en: '2026-09-01T00:00:00Z',
    voltage_linea_V: null,
    ...sobrescribir,
  }
}

describe('contrato GET /api/v1/dispositivos → DispositivoSchema', () => {
  it('parsea un dispositivo con los valores por defecto del DTO', () => {
    expect(DispositivoSchema.safeParse(dispositivoDelBackend()).success).toBe(true)
  })

  it('parsea un dispositivo cuya categoría tarifaria viene de la acometida (T3-MT)', () => {
    // `DatosMaestrosMedidorService.aplicar_contrato` copia `categoria_tarifaria` de la acometida
    // del unifilar (data/organizaciones.yml: metadatos_placa.categoria_tarifaria: T3-MT). El DTO
    // lo declara `str | None`, así que el valor es válido para el backend.
    const resultado = DispositivoSchema.safeParse(
      dispositivoDelBackend({ categoria_tarifaria: 'T3-MT' }),
    )
    expect(resultado.success).toBe(true)
  })

  it('acepta categoria_tarifaria nula', () => {
    expect(
      DispositivoSchema.safeParse(dispositivoDelBackend({ categoria_tarifaria: null })).success,
    ).toBe(true)
  })
})
