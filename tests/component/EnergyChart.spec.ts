import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'

import EnergyChart from '@/features/telemetria/components/EnergyChart.vue'
import { acumuladoEnergia } from '../fixtures'

describe('features/telemetria/components/EnergyChart', () => {
  it('muestra Sin datos sin energías', () => {
    const wrapper = mount(EnergyChart, { props: { energias: [] } })
    expect(wrapper.text()).toContain('Sin datos')
    expect(wrapper.find('polyline').exists()).toBe(false)
  })

  it('dibuja polyline con datos', () => {
    const wrapper = mount(EnergyChart, { props: { energias: [acumuladoEnergia] } })
    expect(wrapper.find('polyline').exists()).toBe(true)
  })
})
