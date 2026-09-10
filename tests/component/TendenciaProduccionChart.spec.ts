import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'

import TendenciaProduccionChart from '@/features/disponibilidad/components/TendenciaProduccionChart.vue'
import type { PuntoProduccionHora } from '@/core/types/produccion'

const serieHoraria: PuntoProduccionHora[] = [
  { hora: '06:00', bolsas: 980, manijas: 1000, impresiones: 1020 },
  { hora: '07:00', bolsas: 1960, manijas: 2000, impresiones: 2040 },
  { hora: '08:00', bolsas: 2940, manijas: 3000, impresiones: 3060 },
]

describe('features/disponibilidad/components/TendenciaProduccionChart', () => {
  it('muestra Sin datos sin serie horaria', () => {
    const wrapper = mount(TendenciaProduccionChart, { props: { serieHoraria: [] } })
    expect(wrapper.text()).toContain('Sin datos')
    expect(wrapper.findAll('polyline').length).toBe(0)
  })

  it('dibuja una polyline por serie (bolsas, manijas, impresiones)', () => {
    const wrapper = mount(TendenciaProduccionChart, { props: { serieHoraria } })
    expect(wrapper.findAll('polyline').length).toBe(3)
  })

  it('renderiza la leyenda con las tres series', () => {
    const wrapper = mount(TendenciaProduccionChart, { props: { serieHoraria } })
    expect(wrapper.text()).toContain('Bolsas')
    expect(wrapper.text()).toContain('Manijas')
    expect(wrapper.text()).toContain('Impresiones')
  })

  it('maneja interacción de hover mostrando el tooltip con los tres valores', async () => {
    const wrapper = mount(TendenciaProduccionChart, { props: { serieHoraria } })

    const svg = wrapper.find('svg')
    svg.element.getBoundingClientRect = () => ({
      left: 0,
      top: 0,
      width: 600,
      height: 260,
      right: 600,
      bottom: 260,
      x: 0,
      y: 0,
      toJSON: () => {},
    })

    await svg.trigger('mousemove', { clientX: 300 })
    const tooltip = wrapper.find('.pointer-events-none')
    expect(tooltip.exists()).toBe(true)
    expect(tooltip.text()).toContain('Bolsas')
    expect(tooltip.text()).toContain('Manijas')
    expect(tooltip.text()).toContain('Impresiones')

    await svg.trigger('mouseleave')
  })

  it('declara preserveAspectRatio="none" para estiramiento responsivo', () => {
    const wrapper = mount(TendenciaProduccionChart, { props: { serieHoraria } })
    expect(wrapper.find('svg').attributes('preserveAspectRatio')).toBe('none')
  })
})
