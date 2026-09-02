import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'

import EnergyChart from '@/features/telemetria/components/EnergyChart.vue'
import { acumuladoEnergia } from '../fixtures'

describe('features/telemetria/components/EnergyChart', () => {
  it('muestra Sin datos sin energías', () => {
    const wrapper = mount(EnergyChart, { props: { energias: [] } })
    expect(wrapper.text()).toContain('Sin datos')
    expect(wrapper.findAll('rect.barra-energia').length).toBe(0)
  })

  it('dibuja barras con datos y muestra KPIs consolidados del período', () => {
    const wrapper = mount(EnergyChart, { props: { energias: [acumuladoEnergia] } })
    const barras = wrapper.findAll('rect.barra-energia')
    expect(barras.length).toBeGreaterThanOrEqual(1)

    const totalKpi = wrapper.find('[data-test="energia-total-periodo"]')
    expect(totalKpi.exists()).toBe(true)
    expect(totalKpi.text()).not.toBe('—')
  })

  it('renderiza selector de rango temporal al pie con opciones de 30 días y 12 meses', async () => {
    const wrapper = mount(EnergyChart, {
      props: { energias: [acumuladoEnergia] },
    })

    const boton30d = wrapper.find('[data-test="rango-energia-30d"]')
    const boton12m = wrapper.find('[data-test="rango-energia-12m"]')

    expect(boton30d.exists()).toBe(true)
    expect(boton12m.exists()).toBe(true)

    // 30 días activo por defecto
    expect(boton30d.classes()).toContain('text-dm-success')

    // Clic en 12 meses
    await boton12m.trigger('click')
    expect(wrapper.emitted('cambiarRango')).toBeTruthy()
    expect(wrapper.emitted('cambiarRango')?.[0]).toEqual(['12m', 365])
    expect(wrapper.emitted('update:rango')?.[0]).toEqual(['12m'])

    // Clic en 30 días
    await boton30d.trigger('click')
    expect(wrapper.emitted('cambiarRango')?.[1]).toEqual(['30d', 30])
    expect(wrapper.emitted('update:rango')?.[1]).toEqual(['30d'])
  })

  it('agrupa datos por mes en modo 12 meses y adapta las marcas del eje X', () => {
    const e1 = {
      ...acumuladoEnergia,
      id: 1,
      registrado_en: '2026-07-15T12:00:00Z',
      net_active_energy_kwh: 100,
    }
    const e2 = {
      ...acumuladoEnergia,
      id: 2,
      registrado_en: '2026-07-20T12:00:00Z',
      net_active_energy_kwh: 150,
    }
    const e3 = {
      ...acumuladoEnergia,
      id: 3,
      registrado_en: '2026-08-01T12:00:00Z',
      net_active_energy_kwh: 200,
    }

    const wrapper = mount(EnergyChart, {
      props: {
        energias: [e1, e2, e3],
        rango: '12m',
      },
    })

    // Se agrupan los 2 registros de Julio en 1 barra (250 kWh) y 1 de Agosto (200 kWh) -> 2 barras
    const barras = wrapper.findAll('rect.barra-energia')
    expect(barras.length).toBe(2)
  })

  it('dibuja el día más antiguo a la izquierda en modo 30d aunque lleguen en orden descendente', () => {
    const vieja = {
      ...acumuladoEnergia,
      id: 1,
      registrado_en: '2026-08-10T12:00:00Z',
      net_active_energy_kwh: 10,
    }
    const media = {
      ...acumuladoEnergia,
      id: 2,
      registrado_en: '2026-08-20T12:00:00Z',
      net_active_energy_kwh: 20,
    }
    const nueva = {
      ...acumuladoEnergia,
      id: 3,
      registrado_en: '2026-08-30T12:00:00Z',
      net_active_energy_kwh: 30,
    }

    const wrapper = mount(EnergyChart, {
      props: { energias: [nueva, media, vieja], rango: '30d' },
    })

    const etiquetas = wrapper.findAll('.eje-x text').map((n) => n.text())
    const formatear = (iso: string) =>
      new Date(iso).toLocaleDateString('es-AR', { day: '2-digit', month: '2-digit' })

    expect(etiquetas[0]).toBe(formatear('2026-08-10T12:00:00Z'))
    expect(etiquetas[etiquetas.length - 1]).toBe(formatear('2026-08-30T12:00:00Z'))
  })

  it('maneja interacción de hover para activar tooltip con la energía consumida', async () => {
    const wrapper = mount(EnergyChart, {
      props: { energias: [acumuladoEnergia] },
    })

    const barra = wrapper.find('rect.barra-energia')
    expect(barra.exists()).toBe(true)

    await barra.trigger('mouseenter')
    const tooltip = wrapper.find('.tooltip-energia')
    expect(tooltip.exists()).toBe(true)

    await barra.trigger('mouseleave')
    expect(wrapper.find('.tooltip-energia').exists()).toBe(false)
  })

  it('maneja eventos de mousemove y touchmove en el SVG de EnergyChart', async () => {
    const wrapper = mount(EnergyChart, {
      props: { energias: [acumuladoEnergia] },
    })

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

    // Mousemove en coordenadas válidas
    await svg.trigger('mousemove', { clientX: 200 })
    expect(wrapper.find('.tooltip-energia').exists()).toBe(true)

    // Mousemove fuera de márgenes
    await svg.trigger('mousemove', { clientX: 10 })
    expect(wrapper.find('.tooltip-energia').exists()).toBe(false)

    // Touch events
    await svg.trigger('touchstart', {
      touches: [{ clientX: 200, clientY: 50 }],
    })
    expect(wrapper.find('.tooltip-energia').exists()).toBe(true)

    await svg.trigger('touchmove', {
      touches: [{ clientX: 10, clientY: 50 }],
    })
    expect(wrapper.find('.tooltip-energia').exists()).toBe(false)

    await svg.trigger('touchend')
    expect(wrapper.find('.tooltip-energia').exists()).toBe(false)
  })
})
