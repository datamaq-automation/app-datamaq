import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'

import type { AnaliticaCalidadEnergia } from '@/core/types/telemetria'
import BannerPenalizacionReactiva from '@/features/telemetria/components/BannerPenalizacionReactiva.vue'

import { analiticaValida } from '../fixtures'

describe('features/telemetria/components/BannerPenalizacionReactiva', () => {
  it('renderiza el monto mensual estimado y el banco de capacitores sugerido', () => {
    const wrapper = mount(BannerPenalizacionReactiva, { props: { analitica: analiticaValida } })

    const banner = wrapper.find('[data-test="banner-penalizacion-reactiva"]')
    expect(banner.exists()).toBe(true)
    expect(banner.text()).toContain('Alerta de Penalización por Energía Reactiva')
    expect(banner.text()).toContain('1.098.487,80')
    expect(banner.text()).toContain('50.00 kVAr')
  })

  it('omite el banco sugerido cuando el backend se abstiene de dimensionarlo', () => {
    const sinBanco: AnaliticaCalidadEnergia = { ...analiticaValida, banco_sugerido_kvar: null }
    const wrapper = mount(BannerPenalizacionReactiva, { props: { analitica: sinBanco } })

    expect(wrapper.text()).toContain('Alerta de Penalización por Energía Reactiva')
    expect(wrapper.text()).not.toContain('Banco de capacitores sugerido')
  })
})
