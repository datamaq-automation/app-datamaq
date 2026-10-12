import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'

import EnergyChart from '@/features/telemetria/components/EnergyChart.vue'
import {
  energiaAgregadaPrimerPeriodo,
  energiaAgregadaValida,
  energiaAgregadaValida2,
} from '../fixtures'

describe('features/telemetria/components/EnergyChart', () => {
  it('muestra Sin datos sin energías', () => {
    const wrapper = mount(EnergyChart, { props: { energias: [] } })
    expect(wrapper.text()).toContain('Sin datos')
    expect(wrapper.findAll('rect.barra-energia').length).toBe(0)
  })

  it('muestra Sin datos y omite barra cuando solo llega el primer periodo nulo', () => {
    const wrapper = mount(EnergyChart, { props: { energias: [energiaAgregadaPrimerPeriodo] } })
    expect(wrapper.text()).toContain('Sin datos')
    expect(wrapper.findAll('rect.barra-energia').length).toBe(0)
  })

  it('dibuja barras con datos omitiendo el periodo nulo y muestra KPIs consolidados del período', () => {
    const wrapper = mount(EnergyChart, {
      props: {
        energias: [energiaAgregadaPrimerPeriodo, energiaAgregadaValida, energiaAgregadaValida2],
      },
    })
    const barras = wrapper.findAll('rect.barra-energia')
    // Se omitió el primer periodo nulo, quedan 2 barras
    expect(barras.length).toBe(2)

    const totalKpi = wrapper.find('[data-test="energia-total-periodo"]')
    expect(totalKpi.exists()).toBe(true)
    expect(totalKpi.text()).toContain('12') // 5 + 7 = 12 kWh

    const promedioKpi = wrapper.find('[data-test="energia-promedio-periodo"]')
    expect(promedioKpi.exists()).toBe(true)
    expect(promedioKpi.text()).toContain('6') // 12 / 2 = 6 kWh
  })

  it('renderiza selector de rango temporal al pie con opciones de 30 días y 12 meses', async () => {
    const wrapper = mount(EnergyChart, {
      props: { energias: [energiaAgregadaValida] },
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

  it('renderiza una barra por cada mes en modo 12 meses sin reagrupación manual en cliente', () => {
    const m1 = {
      periodo: '2026-06-01',
      energia_activa_neta_kwh: null,
      periodos_sin_datos_previos: 0,
    }
    const m2 = {
      periodo: '2026-07-01',
      energia_activa_neta_kwh: 150,
      periodos_sin_datos_previos: 0,
    }
    const m3 = {
      periodo: '2026-08-01',
      energia_activa_neta_kwh: 200,
      periodos_sin_datos_previos: 0,
    }

    const wrapper = mount(EnergyChart, {
      props: {
        energias: [m1, m2, m3],
        rango: '12m',
      },
    })

    // m1 es nulo (omitido), m2 y m3 se dibujan como 2 barras de mes
    const barras = wrapper.findAll('rect.barra-energia')
    expect(barras.length).toBe(2)

    const etiquetas = wrapper.findAll('.eje-x text').map((n) => n.text())
    expect(etiquetas.length).toBe(2)
  })

  it('dibuja el día más antiguo a la izquierda en modo 30d aunque lleguen en orden descendente', () => {
    const vieja = {
      periodo: '2026-08-10',
      energia_activa_neta_kwh: 10,
      periodos_sin_datos_previos: 0,
    }
    const media = {
      periodo: '2026-08-20',
      energia_activa_neta_kwh: 20,
      periodos_sin_datos_previos: 0,
    }
    const nueva = {
      periodo: '2026-08-30',
      energia_activa_neta_kwh: 30,
      periodos_sin_datos_previos: 0,
    }

    const wrapper = mount(EnergyChart, {
      props: { energias: [nueva, media, vieja], rango: '30d' },
    })

    const etiquetas = wrapper.findAll('.eje-x text').map((n) => n.text())
    const formatear = (periodo: string) =>
      new Date(`${periodo}T00:00:00`).toLocaleDateString('es-AR', {
        day: '2-digit',
        month: '2-digit',
      })
    expect(etiquetas[0]).toBe(formatear('2026-08-10'))
    expect(etiquetas[etiquetas.length - 1]).toBe(formatear('2026-08-30'))
  })

  it('maneja interacción de hover para activar tooltip con la energía consumida', async () => {
    const wrapper = mount(EnergyChart, {
      props: { energias: [energiaAgregadaValida] },
    })

    const barra = wrapper.find('rect.barra-energia')
    expect(barra.exists()).toBe(true)

    await barra.trigger('mouseenter')
    const tooltip = wrapper.find('.tooltip-energia')
    expect(tooltip.exists()).toBe(true)

    await barra.trigger('mouseleave')
    expect(wrapper.find('.tooltip-energia').exists()).toBe(false)
  })

  it('el tooltip diario incluye el día de la semana (T5)', async () => {
    const wrapper = mount(EnergyChart, {
      props: {
        energias: [
          { periodo: '2026-09-20', energia_activa_neta_kwh: 12.5, periodos_sin_datos_previos: 0 },
        ],
      },
    })
    await wrapper.find('rect.barra-energia').trigger('mouseenter')
    const texto = wrapper.find('.tooltip-energia').text()
    expect(texto).toContain('dom')
    expect(texto).toMatch(/20\/0?9/)
  })

  it('maneja eventos de mousemove y touchmove en el SVG de EnergyChart', async () => {
    const wrapper = mount(EnergyChart, {
      props: { energias: [energiaAgregadaValida] },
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

  it('declara preserveAspectRatio="none" para estiramiento responsivo', () => {
    const wrapper = mount(EnergyChart, {
      props: { energias: [energiaAgregadaValida] },
    })
    const svg = wrapper.find('svg')
    expect(svg.attributes('preserveAspectRatio')).toBe('none')
  })
})
