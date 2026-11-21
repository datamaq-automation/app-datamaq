import { describe, expect, it } from 'vitest'
import { MaquinaInferidaSchema } from '@/core/schemas/maquina'

describe('core/schemas/maquina - MaquinaInferidaSchema', () => {
  it('valida una máquina inferida válida completa', () => {
    const raw = {
      id: 'inf-1',
      dispositivo_id: 'dev-tgbt-arriba',
      nombre: 'UPP ~90.7 kW TGBT Arriba',
      potencia_w: 90700,
      dispersion_w: 1200,
      origen: 'INFERIDA',
      confianza: 'alta',
      muestras: 45,
    }

    const parsed = MaquinaInferidaSchema.parse(raw)
    expect(parsed).toEqual(raw)
  })

  it('aplica defaults para dispersion_w (0) y origen ("INFERIDA")', () => {
    const raw = {
      id: 'inf-2',
      dispositivo_id: 'dev-tgbt-abajo',
      nombre: 'Bomba ~75.0 kW',
      potencia_w: 75000,
      confianza: 'media',
      muestras: 18,
    }

    const parsed = MaquinaInferidaSchema.parse(raw)
    expect(parsed.dispersion_w).toBe(0)
    expect(parsed.origen).toBe('INFERIDA')
    expect(parsed.confianza).toBe('media')
  })

  it('falla si confianza no es alta, media o baja', () => {
    const raw = {
      id: 'inf-3',
      dispositivo_id: 'dev-1',
      nombre: 'X',
      potencia_w: 5000,
      confianza: 'desconocida',
      muestras: 10,
    }

    expect(() => MaquinaInferidaSchema.parse(raw)).toThrow()
  })

  it('falla si faltan campos obligatorios', () => {
    expect(() => MaquinaInferidaSchema.parse({})).toThrow()
  })
})
