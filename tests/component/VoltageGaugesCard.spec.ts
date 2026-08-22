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

  it('calcula y muestra el voltaje promedio trifásico y el desbalance', () => {
    const wrapper = mount(VoltageGaugesCard, {
      props: {
        instantanea: lecturaInstantanea,
      },
    })

    // Promedio de 223.4, 222.1, 223.9 = 223.13 V -> "223.1 V"
    const promedio = wrapper.find('[data-test="voltaje-promedio"]')
    expect(promedio.exists()).toBe(true)
    expect(promedio.text()).toBe('223.1 V')

    const desbalance = wrapper.find('[data-test="desbalance-voltaje"]')
    expect(desbalance.exists()).toBe(true)
    expect(desbalance.text()).toContain('%')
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

  it('aplica clases de estado según los rangos de tensión sincronizados con backend', () => {
    const instantaneaAnormal = {
      ...lecturaInstantanea,
      fase_r: { ...lecturaInstantanea.fase_r, voltage_V: 185.0 }, // Peligro (<190V)
      fase_s: { ...lecturaInstantanea.fase_s, voltage_V: 195.0 }, // Advertencia (190-200V)
      fase_t: { ...lecturaInstantanea.fase_t, voltage_V: 220.0 }, // Óptimo (200-240V)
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

  it('muestra badge de alerta cuando el desbalance supera el 2%', () => {
    const instantaneaDesbalanceada = {
      ...lecturaInstantanea,
      fase_r: { ...lecturaInstantanea.fase_r, voltage_V: 235.0 },
      fase_s: { ...lecturaInstantanea.fase_s, voltage_V: 220.0 },
      fase_t: { ...lecturaInstantanea.fase_t, voltage_V: 205.0 },
      // Promedio = 220.0, max desviación = 15.0, desbalance = 15/220 * 100 = 6.82% (> 2%)
    }

    const wrapper = mount(VoltageGaugesCard, {
      props: {
        instantanea: instantaneaDesbalanceada,
      },
    })

    const badge = wrapper.find('[data-test="alerta-desbalance-badge"]')
    expect(badge.exists()).toBe(true)
    expect(badge.text()).toContain('Desbalance > 2%')
  })
})
