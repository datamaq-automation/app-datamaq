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

  it('dibuja polyline con datos', () => {
    const wrapper = mount(PowerChart, { props: { lecturas: [lecturaInstantanea] } })
    expect(wrapper.find('polyline').exists()).toBe(true)
  })
})
