import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'

import LatestReadingCard from '@/features/telemetria/components/LatestReadingCard.vue'
import { acumuladoEnergia, lecturaInstantanea } from '../fixtures'

describe('features/telemetria/components/LatestReadingCard', () => {
  it('muestra placeholders con datos nulos', () => {
    const wrapper = mount(LatestReadingCard, {
      props: { instantanea: null, energia: null },
    })
    expect(wrapper.get('[data-test="potencia"]').text()).toBe('—')
    expect(wrapper.get('[data-test="factor"]').text()).toBe('—')
    expect(wrapper.get('[data-test="energia"]').text()).toBe('—')
    expect(wrapper.get('[data-test="tension-R"]').text()).toBe('—')
    expect(wrapper.get('[data-test="tension-S"]').text()).toBe('—')
    expect(wrapper.get('[data-test="tension-T"]').text()).toBe('—')
    expect(wrapper.get('[data-test="tension-N"]').text()).toBe('—')
    expect(wrapper.get('[data-test="corriente-R"]').text()).toBe('—')
    expect(wrapper.get('[data-test="corriente-S"]').text()).toBe('—')
    expect(wrapper.get('[data-test="corriente-T"]').text()).toBe('—')
    expect(wrapper.get('[data-test="corriente-N"]').text()).toBe('—')
  })

  it('formatea valores presentes, muestra Neutro estimado y badge de Standby en 3 TIs', () => {
    const wrapper = mount(LatestReadingCard, {
      props: {
        instantanea: lecturaInstantanea,
        energia: acumuladoEnergia,
        fasesConTi: 'R,S,T',
      },
    })
    expect(wrapper.get('[data-test="potencia"]').text()).not.toBe('—')
    expect(wrapper.get('[data-test="energia"]').text()).not.toBe('—')
    expect(wrapper.get('[data-test="tension-R"]').text()).toBe('223.4 V')
    expect(wrapper.get('[data-test="tension-S"]').text()).toBe('222.1 V')
    expect(wrapper.get('[data-test="tension-T"]').text()).toBe('223.9 V')
    expect(wrapper.get('[data-test="tension-N"]').text()).toBe('—')
    expect(wrapper.get('[data-test="corriente-R"]').text()).toBe('1.20 A')
    expect(wrapper.get('[data-test="corriente-S"]').text()).toBe('1.10 A')
    expect(wrapper.get('[data-test="corriente-T"]').text()).toBe('1.30 A')
    expect(wrapper.get('[data-test="corriente-N"]').text()).toBe('45.20 A')

    // Badge de neutro estimado
    expect(wrapper.find('[data-test="badge-estimado-N"]').exists()).toBe(true)
    expect(wrapper.find('[data-test="badge-estimado-N"]').text()).toBe('Est.')

    // Como las corrientes de prueba son < 3A con tensión > 180V, se activa el badge de standby
    expect(wrapper.find('[data-test="badge-standby-R"]').exists()).toBe(true)
    expect(wrapper.find('[data-test="badge-standby-R"]').text()).toBe('Standby')
  })

  it('muestra badge Sin TI y oculta corriente residual cuando la fase no tiene TI instalado (ej. 2-TI "S,T")', () => {
    const wrapper = mount(LatestReadingCard, {
      props: {
        instantanea: lecturaInstantanea,
        energia: acumuladoEnergia,
        fasesConTi: 'S,T',
      },
    })
    // Tensión sigue presente
    expect(wrapper.get('[data-test="tension-R"]').text()).toBe('223.4 V')
    // Corriente de R se muestra como '—' con badge Sin TI
    expect(wrapper.get('[data-test="corriente-R"]').text()).toContain('—')
    expect(wrapper.find('[data-test="badge-sinti-R"]').exists()).toBe(true)
    expect(wrapper.find('[data-test="badge-sinti-R"]').text()).toBe('Sin TI')

    // Fases S y T con TI muestran amperaje normal
    expect(wrapper.get('[data-test="corriente-S"]').text()).toBe('1.10 A')
    expect(wrapper.get('[data-test="corriente-T"]').text()).toBe('1.30 A')
  })
})
