import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'

import type { ItemAtribucion } from '@/core/types/cargas'
import CargasDonutChart from '@/features/analisis-cargas/components/CargasDonutChart.vue'

describe('features/analisis-cargas/components/CargasDonutChart.vue', () => {
  const itemsMock: ItemAtribucion[] = [
    {
      carga_id: 'c-1',
      nombre: 'Heladera con Freezer',
      energia_kwh: 40.0,
      porcentaje: 40.0,
      intervalos: 80,
      confianza_media: 0.92,
    },
    {
      carga_id: 'c-2',
      nombre: 'Termotanque eléctrico',
      energia_kwh: 30.0,
      porcentaje: 30.0,
      intervalos: 15,
      confianza_media: 0.98,
    },
  ]

  it('renderiza SVG del donut con leyenda de cargas y residual honesto', () => {
    const wrapper = mount(CargasDonutChart, {
      props: {
        items: itemsMock,
        residualKwh: 30.0,
        residualPorcentaje: 30.0,
        totalKwh: 100.0,
      },
    })

    expect(wrapper.find('svg').exists()).toBe(true)
    expect(wrapper.text()).toContain('Heladera con Freezer')
    expect(wrapper.text()).toContain('Termotanque eléctrico')
    expect(wrapper.text()).toContain('Residual (No atribuido)')
    expect(wrapper.text()).toContain('40.0%')
    expect(wrapper.text()).toContain('30.0%')
  })

  it('muestra estado vacío cuando no hay ítems ni energía', () => {
    const wrapper = mount(CargasDonutChart, {
      props: {
        items: [],
        residualKwh: null,
        residualPorcentaje: null,
        totalKwh: null,
      },
    })

    expect(wrapper.text()).toContain('Sin datos de atribución')
  })
})
