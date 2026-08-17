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
  })

  it('formatea valores presentes', () => {
    const wrapper = mount(LatestReadingCard, {
      props: { instantanea: lecturaInstantanea, energia: acumuladoEnergia },
    })
    expect(wrapper.get('[data-test="potencia"]').text()).not.toBe('—')
    expect(wrapper.get('[data-test="energia"]').text()).not.toBe('—')
  })
})
