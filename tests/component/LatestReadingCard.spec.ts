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
    expect(wrapper.get('[data-test="corriente-R"]').text()).toBe('—')
    expect(wrapper.get('[data-test="corriente-S"]').text()).toBe('—')
    expect(wrapper.get('[data-test="corriente-T"]').text()).toBe('—')
  })

  it('formatea valores presentes y muestra badge de Standby cuando corresponde (ej. instalación 2-TI)', () => {
    const wrapper = mount(LatestReadingCard, {
      props: { instantanea: lecturaInstantanea, energia: acumuladoEnergia },
    })
    expect(wrapper.get('[data-test="potencia"]').text()).not.toBe('—')
    expect(wrapper.get('[data-test="energia"]').text()).not.toBe('—')
    expect(wrapper.get('[data-test="tension-R"]').text()).toBe('223.4 V')
    expect(wrapper.get('[data-test="tension-S"]').text()).toBe('222.1 V')
    expect(wrapper.get('[data-test="tension-T"]').text()).toBe('223.9 V')
    expect(wrapper.get('[data-test="corriente-R"]').text()).toBe('1.20 A')
    expect(wrapper.get('[data-test="corriente-S"]').text()).toBe('1.10 A')
    expect(wrapper.get('[data-test="corriente-T"]').text()).toBe('1.30 A')

    // Como las corrientes de prueba son < 3A con tensión > 180V, se activa el badge de standby
    expect(wrapper.find('[data-test="badge-standby-R"]').exists()).toBe(true)
    expect(wrapper.find('[data-test="badge-standby-R"]').text()).toBe('Standby')
  })
})
