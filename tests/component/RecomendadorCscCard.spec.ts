import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'

import RecomendadorCscCard from '@/features/facturas/components/RecomendadorCscCard.vue'

describe('features/facturas/components/RecomendadorCscCard.vue', () => {
  it('renderiza la CSC actual, la CSC recomendada óptima y el ahorro anual proyectado', () => {
    const recomendacion = {
      cscActualKw: 850,
      cscOptimaKw: 720,
      ahorroAnualArs: 1850000,
    }

    const wrapper = mount(RecomendadorCscCard, {
      props: { recomendacion },
    })

    const cscActual = wrapper.find('[data-test="csc-actual"]')
    const cscOptima = wrapper.find('[data-test="csc-optima"]')
    const ahorro = wrapper.find('[data-test="ahorro-anual-proyectado"]')

    expect(cscActual.exists()).toBe(true)
    expect(cscActual.text()).toContain('850')

    expect(cscOptima.exists()).toBe(true)
    expect(cscOptima.text()).toContain('720')

    expect(ahorro.exists()).toBe(true)
    expect(ahorro.text()).toContain('1.850.000')
  })

  it('incluye el descargo legal obligatorio al pie de forma exacta e inalterada', () => {
    const recomendacion = {
      cscActualKw: 850,
      cscOptimaKw: 720,
      ahorroAnualArs: 1850000,
    }

    const wrapper = mount(RecomendadorCscCard, {
      props: { recomendacion },
    })

    const descargo = wrapper.find('[data-test="descargo-legal-recomendador"]')
    expect(descargo.exists()).toBe(true)
    expect(descargo.text()).toBe(
      'Escenario Técnico Sugerido (Informativo). Simulación determinista basada en el historial registrado. No constituye asesoramiento legal vinculante ni orden de modificación contractual ante la distribuidora.',
    )
  })

  it('muestra estado vacío cuando no se proporciona una recomendación', () => {
    const wrapper = mount(RecomendadorCscCard, {
      props: { recomendacion: null },
    })

    expect(wrapper.find('[data-test="recomendador-empty"]').exists()).toBe(true)
    expect(wrapper.find('[data-test="csc-actual"]').exists()).toBe(false)
  })
})
