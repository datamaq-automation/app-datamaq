import { describe, expect, it } from 'vitest'

import { TOPOLOGIA_INICIAL } from '@/features/telemetria/data/semillaPlantaGarin'
import { presentarNodoSeleccionado } from '@/features/telemetria/dominio/presentadorNodoUnifilar'

describe('features/telemetria/dominio/presentadorNodoUnifilar', () => {
  const contextoBase = {
    topologia: TOPOLOGIA_INICIAL,
    alimentadoresConTelemetria: TOPOLOGIA_INICIAL.alimentadores.map((a) => ({
      ...a,
      dispositivo_asociado: null,
      telemetria_en_vivo: null,
    })),
    potenciaActivaTotalPlantaW: 0,
    potenciaAparenteTotalPlantaVA: 0,
    cargaTrafoPorcentaje: 0,
    cargaBarraPorcentaje: 0,
  }

  it('devuelve null si no hay nodoId', () => {
    expect(presentarNodoSeleccionado({ ...contextoBase, nodoId: null })).toBeNull()
  })

  it('presenta acometida', () => {
    const res = presentarNodoSeleccionado({ ...contextoBase, nodoId: 'acometida' })
    expect(res?.tipo).toBe('acometida')
    expect(res?.titulo).toContain('Acometida')
  })

  it('presenta trafo con carga si potencia > 0', () => {
    const res = presentarNodoSeleccionado({
      ...contextoBase,
      nodoId: 'trafo',
      potenciaActivaTotalPlantaW: 500000,
      potenciaAparenteTotalPlantaVA: 520000,
      cargaTrafoPorcentaje: 52,
    })
    expect(res?.tipo).toBe('transformador')
    expect(res?.datos.some((d) => d.etiqueta === 'Carga Estimada Trafo')).toBe(true)
  })

  it('presenta tgbt con carga de barra si potencia > 0', () => {
    const res = presentarNodoSeleccionado({
      ...contextoBase,
      nodoId: 'tgbt',
      potenciaActivaTotalPlantaW: 500000,
      cargaBarraPorcentaje: 65,
    })
    expect(res?.tipo).toBe('tgbt')
    expect(res?.datos.some((d) => d.etiqueta === 'Carga Barra Colectora')).toBe(true)
  })

  it('presenta capacitor', () => {
    const res = presentarNodoSeleccionado({ ...contextoBase, nodoId: 'capacitor' })
    expect(res?.tipo).toBe('capacitor')
    expect(res?.subtitulo).toContain('150 kVAr')
  })

  it('presenta alimentador seccional', () => {
    const res = presentarNodoSeleccionado({ ...contextoBase, nodoId: 'alim-01' })
    expect(res?.tipo).toBe('seccional')
    expect(res?.titulo).toContain('Q01')
  })
})
