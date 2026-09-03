import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'

import PowerHistogramChart from '@/features/telemetria/components/PowerHistogramChart.vue'
import type { LecturaInstantanea } from '@/core/types/telemetria'
import { lecturaInstantanea } from '../fixtures'

function lecturaConPotencia(potenciaW: number | null, idx: number): LecturaInstantanea {
  return {
    ...lecturaInstantanea,
    id: idx,
    registrado_en: `2026-08-${String(10 + idx).padStart(2, '0')}T12:00:00Z`,
    potencia_activa_total_W: potenciaW,
  }
}

// Muestra bimodal: un grupo de standby (~50W) y otro operativo (~5000W), con hueco entre ambos.
const lecturasStandby = Array.from({ length: 10 }, (_, i) => lecturaConPotencia(50 + i, i))
const lecturasOperativas = Array.from({ length: 5 }, (_, i) => lecturaConPotencia(5000 - i, 10 + i))
const lecturasBimodal = [...lecturasStandby, ...lecturasOperativas]

describe('features/telemetria/components/PowerHistogramChart', () => {
  it('muestra Sin datos sin lecturas', () => {
    const wrapper = mount(PowerHistogramChart, { props: { lecturas: [] } })
    expect(wrapper.text()).toContain('Sin datos')
    expect(wrapper.findAll('rect.barra-histograma').length).toBe(0)
  })

  it('muestra Sin datos cuando ninguna lectura tiene potencia_activa_total_W válida', () => {
    const wrapper = mount(PowerHistogramChart, {
      props: { lecturas: [lecturaConPotencia(null, 0), lecturaConPotencia(null, 1)] },
    })
    expect(wrapper.text()).toContain('Sin datos')
    expect(wrapper.findAll('rect.barra-histograma').length).toBe(0)
  })

  it('dibuja barras separadas para una distribución bimodal y muestra el total de lecturas', () => {
    const wrapper = mount(PowerHistogramChart, { props: { lecturas: lecturasBimodal } })

    const barras = wrapper.findAll('rect.barra-histograma')
    // Al menos dos grupos de barras no contiguos (standby y operativo), con hueco entre medio.
    expect(barras.length).toBeGreaterThanOrEqual(2)
    expect(barras.length).toBeLessThan(24)

    const totalKpi = wrapper.find('[data-test="histograma-total-lecturas"]')
    expect(totalKpi.exists()).toBe(true)
    expect(totalKpi.text()).toBe('15')
  })

  it('ignora lecturas con potencia nula al construir los bins pero cuenta las válidas', () => {
    const wrapper = mount(PowerHistogramChart, {
      props: { lecturas: [...lecturasBimodal, lecturaConPotencia(null, 99)] },
    })
    const totalKpi = wrapper.find('[data-test="histograma-total-lecturas"]')
    expect(totalKpi.text()).toBe('15')
  })

  it('maneja interacción de hover para activar el tooltip con rango de potencia y conteo', async () => {
    const wrapper = mount(PowerHistogramChart, { props: { lecturas: lecturasBimodal } })

    const barra = wrapper.find('rect.barra-histograma')
    expect(barra.exists()).toBe(true)

    await barra.trigger('mouseenter')
    const tooltip = wrapper.find('.tooltip-histograma')
    expect(tooltip.exists()).toBe(true)
    expect(tooltip.text()).toMatch(/W/)
    expect(tooltip.text()).toContain('Lecturas:')

    await barra.trigger('mouseleave')
    expect(wrapper.find('.tooltip-histograma').exists()).toBe(false)
  })

  it('maneja eventos de mousemove y touchmove en el SVG', async () => {
    const wrapper = mount(PowerHistogramChart, { props: { lecturas: lecturasBimodal } })

    const svg = wrapper.find('svg')
    expect(svg.exists()).toBe(true)

    svg.element.getBoundingClientRect = () => ({
      left: 0,
      top: 0,
      width: 600,
      height: 240,
      right: 600,
      bottom: 240,
      x: 0,
      y: 0,
      toJSON: () => {},
    })

    await svg.trigger('mousemove', { clientX: 200 })
    expect(wrapper.find('.tooltip-histograma').exists()).toBe(true)

    await svg.trigger('mousemove', { clientX: 10 })
    expect(wrapper.find('.tooltip-histograma').exists()).toBe(false)

    await svg.trigger('touchstart', { touches: [{ clientX: 200, clientY: 50 }] })
    expect(wrapper.find('.tooltip-histograma').exists()).toBe(true)

    await svg.trigger('touchmove', { touches: [{ clientX: 10, clientY: 50 }] })
    expect(wrapper.find('.tooltip-histograma').exists()).toBe(false)
  })

  it('agrupa todas las lecturas en un único bin cuando la potencia es constante', () => {
    const lecturas = Array.from({ length: 3 }, (_, i) => lecturaConPotencia(1000, i))
    const wrapper = mount(PowerHistogramChart, { props: { lecturas } })

    const barras = wrapper.findAll('rect.barra-histograma')
    expect(barras.length).toBe(1)
    expect(wrapper.find('[data-test="histograma-total-lecturas"]').text()).toBe('3')
  })
})
