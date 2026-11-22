import { describe, expect, it } from 'vitest'

import { CargaSchema, FirmaCargaSchema } from '@/core/schemas/cargas'
import { parsearLista } from '@/core/schemas/parseo'
import { ETIQUETA_ORIGEN_FIRMA } from '@/core/types/cargas'

// Contrato con datamaq-telemetry (#99, #208): OrigenFirma = CHAPA | CAMPANA | INFERIDA | CONFIRMADA.
const FECHA = '2026-10-30T12:00:00Z'

function cargaConOrigen(origen: string) {
  return {
    id: 'carga-1',
    dispositivo_id: 'dev-1',
    nombre: 'Termotanque',
    categoria: 'CALENTAMIENTO_AGUA',
    naturaleza_electrica: 'RESISTIVA',
    patron_operacion: 'CICLICO_TERMOSTATICO',
    potencia_nominal_w: 1800,
    potencia_esperada_w: null,
    firma: {
      potencia_w: 1800,
      origen,
      muestras: 12,
      esta_completa: true,
      es_resistiva: true,
    },
    esta_caracterizada: true,
    activa: true,
    creado_en: FECHA,
    actualizado_en: FECHA,
  }
}

describe('origen de la firma de carga (#99)', () => {
  it.each(['CHAPA', 'CAMPANA', 'INFERIDA', 'CONFIRMADA'])(
    'acepta el origen %s que emite el backend',
    (origen) => {
      expect(FirmaCargaSchema.safeParse(cargaConOrigen(origen).firma).success).toBe(true)
      expect(CargaSchema.safeParse(cargaConOrigen(origen)).success).toBe(true)
    },
  )

  it('una lista con cargas CAMPANA e INFERIDA no descarta ninguna', () => {
    const lista = [cargaConOrigen('CHAPA'), cargaConOrigen('CAMPANA'), cargaConOrigen('INFERIDA')]
    expect(parsearLista(CargaSchema, lista, 'cargas')).toHaveLength(3)
  })

  it('rechaza los valores viejos que el backend nunca emite', () => {
    expect(CargaSchema.safeParse(cargaConOrigen('CAMPANA_ACTIVA')).success).toBe(false)
    expect(CargaSchema.safeParse(cargaConOrigen('MANUAL')).success).toBe(false)
  })

  it('tiene una etiqueta legible para cada origen del backend', () => {
    expect(ETIQUETA_ORIGEN_FIRMA.CHAPA).toBe('Firma de chapa')
    expect(ETIQUETA_ORIGEN_FIRMA.CAMPANA).toBe('Firma medida en campaña')
    expect(ETIQUETA_ORIGEN_FIRMA.INFERIDA).toBe('Firma inferida por el sistema')
    expect(ETIQUETA_ORIGEN_FIRMA.CONFIRMADA).toBe('Firma confirmada por el operador')
  })
})
