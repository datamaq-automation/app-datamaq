import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'

import PowerChart from '@/features/telemetria/components/PowerChart.vue'
import { lecturaInstantanea } from '../fixtures'

describe('features/telemetria/components/PowerChart', () => {
  it('muestra Sin datos sin lecturas', () => {
    const wrapper = mount(PowerChart, { props: { lecturas: [] } })
    expect(wrapper.text()).toContain('Sin datos')
    expect(wrapper.find('polyline').exists()).toBe(false)
  })

  it('dibuja polyline con datos y muestra la leyenda de series trifásicas', () => {
    const wrapper = mount(PowerChart, { props: { lecturas: [lecturaInstantanea] } })

    expect(wrapper.text()).toContain('Total Trifásico')
    expect(wrapper.text()).toContain('Fase R')
    expect(wrapper.text()).toContain('Fase S')
    expect(wrapper.text()).toContain('Fase T')

    const polylines = wrapper.findAll('polyline')
    expect(polylines.length).toBeGreaterThanOrEqual(1)
  })

  it('permite ocultar y mostrar series al hacer clic en los botones de leyenda', async () => {
    const wrapper = mount(PowerChart, { props: { lecturas: [lecturaInstantanea] } })

    const botonFaseR = wrapper.findAll('button').find((b) => b.text().includes('Fase R'))
    expect(botonFaseR?.exists()).toBe(true)

    // Inicialmente 4 polylines (Total, R, S, T)
    expect(wrapper.findAll('polyline').length).toBe(4)

    // Clic para ocultar Fase R
    await botonFaseR?.trigger('click')
    expect(wrapper.findAll('polyline').length).toBe(3)

    // Clic para volver a mostrar Fase R
    await botonFaseR?.trigger('click')
    expect(wrapper.findAll('polyline').length).toBe(4)
  })

  it('maneja eventos de hover del mouse para activar tooltip', async () => {
    const lectura2 = {
      ...lecturaInstantanea,
      id: 2,
      registrado_en: '2026-08-22T10:15:00Z',
      potencia_activa_total_W: 800,
    }

    const wrapper = mount(PowerChart, {
      props: { lecturas: [lecturaInstantanea, lectura2] },
    })

    const svg = wrapper.find('svg')
    expect(svg.exists()).toBe(true)

    // Mock getBoundingClientRect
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

    // Simular mousemove
    await svg.trigger('mousemove', {
      clientX: 200,
    })

    // Simular mouseleave
    await svg.trigger('mouseleave')
  })
})
