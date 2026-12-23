import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'

import { lecturaInstantanea } from '../../fixtures'
import PowerChart from '@/features/telemetria/components/PowerChart.vue'

/** Ancho aproximado de un carácter a 11 px: con el lienzo a escala real, el rótulo no se comprime. */
const ANCHO_CARACTER = 6.3

describe('rótulos del eje Y', () => {
  it('entran completos a la izquierda del área de trazado', () => {
    const base = {
      ...lecturaInstantanea,
      registrado_en: '2026-12-22T10:00:00Z',
      potencia_activa_total_W: 60_000,
    }
    const wrapper = mount(PowerChart, {
      props: {
        lecturas: [base, { ...base, registrado_en: '2026-12-22T11:00:00Z' }],
      },
    })
    const rotulos = wrapper.findAll('.grilla-y text')
    expect(rotulos.length).toBeGreaterThan(0)
    for (const rotulo of rotulos) {
      const ancho = rotulo.text().length * ANCHO_CARACTER
      expect(Number(rotulo.attributes('x')) - ancho, rotulo.text()).toBeGreaterThanOrEqual(0)
    }
  })
})
