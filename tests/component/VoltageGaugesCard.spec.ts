import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'

import VoltageGaugesCard from '@/features/telemetria/components/VoltageGaugesCard.vue'
import { lecturaInstantanea } from '../fixtures'

describe('VoltageGaugesCard', () => {
  it('renderiza los 3 relojes para las fases R, S y T con valores numéricos', () => {
    const wrapper = mount(VoltageGaugesCard, {
      props: {
        instantanea: lecturaInstantanea,
      },
    })

    expect(wrapper.text()).toContain('Fase R')
    expect(wrapper.text()).toContain('Fase S')
    expect(wrapper.text()).toContain('Fase T')

    const valorR = wrapper.find('[data-test="voltaje-r"]')
    const valorS = wrapper.find('[data-test="voltaje-s"]')
    const valorT = wrapper.find('[data-test="voltaje-t"]')

    expect(valorR.exists()).toBe(true)
    expect(valorR.text()).toBe('223.4 V')
    expect(valorS.exists()).toBe(true)
    expect(valorS.text()).toBe('222.1 V')
    expect(valorT.exists()).toBe(true)
    expect(valorT.text()).toBe('223.9 V')
  })

  it('muestra el promedio trifásico y no estima el desbalance sin dato del backend', () => {
    const wrapper = mount(VoltageGaugesCard, {
      props: {
        instantanea: lecturaInstantanea,
      },
    })

    // Promedio de 223.4, 222.1, 223.9 = 223.13 V -> "223.1 V"
    const promedio = wrapper.find('[data-test="voltaje-promedio"]')
    expect(promedio.exists()).toBe(true)
    expect(promedio.text()).toBe('223.1 V')

    // El VUR lo calcula el backend; sin `desbalance_tension_porcentaje` la SPA se abstiene.
    const desbalance = wrapper.find('[data-test="desbalance-voltaje"]')
    expect(desbalance.exists()).toBe(true)
    expect(desbalance.text()).toBe('—')
  })

  it('usa desbalance_tension_porcentaje provisto directamente por el backend si está presente', () => {
    const instantaneaConDesbalanceBackend = {
      ...lecturaInstantanea,
      desbalance_tension_porcentaje: 2.75,
    }

    const wrapper = mount(VoltageGaugesCard, {
      props: {
        instantanea: instantaneaConDesbalanceBackend,
      },
    })

    const desbalance = wrapper.find('[data-test="desbalance-voltaje"]')
    expect(desbalance.text()).toBe('2.75%')

    const badge = wrapper.find('[data-test="alerta-desbalance-badge"]')
    expect(badge.exists()).toBe(true)
    expect(badge.text()).toContain('Desbalance > 2%')
  })

  it('muestra badge crítico cuando el desbalance supera el 3%', () => {
    const instantaneaCritica = {
      ...lecturaInstantanea,
      desbalance_tension_porcentaje: 4.25,
    }

    const wrapper = mount(VoltageGaugesCard, {
      props: {
        instantanea: instantaneaCritica,
      },
    })

    const badge = wrapper.find('[data-test="alerta-desbalance-badge"]')
    expect(badge.exists()).toBe(true)
    expect(badge.text()).toContain('Desbalance Crítico > 3%')
  })

  it('muestra estado vacío cuando instantanea es null', () => {
    const wrapper = mount(VoltageGaugesCard, {
      props: {
        instantanea: null,
      },
    })

    expect(wrapper.find('[data-test="voltaje-r"]').text()).toBe('—')
    expect(wrapper.find('[data-test="voltaje-s"]').text()).toBe('—')
    expect(wrapper.find('[data-test="voltaje-t"]').text()).toBe('—')
    expect(wrapper.find('[data-test="voltaje-promedio"]').text()).toBe('—')
    expect(wrapper.find('[data-test="desbalance-voltaje"]').text()).toBe('—')
  })

  it('aplica clases de estado según los rangos de tensión de 2 niveles (ENRE vs Crítico)', () => {
    const instantaneaAnormal = {
      ...lecturaInstantanea,
      fase_r: { ...lecturaInstantanea.fase_r, voltage_V: 185.0 }, // Peligro (<190V)
      fase_s: { ...lecturaInstantanea.fase_s, voltage_V: 195.0 }, // Advertencia ENRE (190-198V)
      fase_t: { ...lecturaInstantanea.fase_t, voltage_V: 220.0 }, // Óptimo (198-242V)
    }

    const wrapper = mount(VoltageGaugesCard, {
      props: {
        instantanea: instantaneaAnormal,
      },
    })

    const gaugeR = wrapper.find('[data-test="gauge-r"]')
    const gaugeS = wrapper.find('[data-test="gauge-s"]')
    const gaugeT = wrapper.find('[data-test="gauge-t"]')

    expect(gaugeR.classes()).toContain('estado-peligro')
    expect(gaugeS.classes()).toContain('estado-advertencia')
    expect(gaugeT.classes()).toContain('estado-optimo')
  })

  it('muestra marcas del dial entre 180 V y 260 V centradas en 220 V', () => {
    const wrapper = mount(VoltageGaugesCard, {
      props: {
        instantanea: lecturaInstantanea,
      },
    })

    const dialText = wrapper.find('[data-test="gauge-r"]').text()
    // Escalado dinámico: ±10% de 220V = 198–242V
    expect(dialText).toContain('198')
    expect(dialText).toContain('209')
    expect(dialText).toContain('220')
    expect(dialText).toContain('231')
    expect(dialText).toContain('242')

    expect(dialText).not.toContain('160')
    expect(dialText).not.toContain('280')
  })

  it('renderiza los degradés SVG para subtensión y sobretensión en cada dial', () => {
    const wrapper = mount(VoltageGaugesCard, {
      props: {
        instantanea: lecturaInstantanea,
      },
    })

    const svgR = wrapper.find('[data-test="gauge-r"] svg')
    expect(svgR.exists()).toBe(true)

    // Gradientes definidos en <defs>
    expect(svgR.find('#grad-subtension-r').exists()).toBe(true)
    expect(svgR.find('#grad-sobretension-r').exists()).toBe(true)

    // Arcos del dial usando degradé y zona óptima
    expect(svgR.find('[data-test="arco-fondo"]').exists()).toBe(true)
    expect(svgR.find('[data-test="arco-subtension"]').exists()).toBe(true)
    expect(svgR.find('[data-test="arco-optimo"]').exists()).toBe(true)
    expect(svgR.find('[data-test="arco-sobretension"]').exists()).toBe(true)
  })

  it('renderiza únicamente la Fase R y oculta S, T y desbalance en modo monofásico (fasesConTi="R")', () => {
    const wrapper = mount(VoltageGaugesCard, {
      props: {
        instantanea: lecturaInstantanea,
        fasesConTi: 'R',
      },
    })

    expect(wrapper.find('[data-test="gauge-r"]').exists()).toBe(true)
    expect(wrapper.find('[data-test="gauge-s"]').exists()).toBe(false)
    expect(wrapper.find('[data-test="gauge-t"]').exists()).toBe(false)
    expect(wrapper.find('[data-test="desbalance-voltaje"]').exists()).toBe(false)
  })
})
