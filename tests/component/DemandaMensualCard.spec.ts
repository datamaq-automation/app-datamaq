import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'

import DemandaMensualCard from '@/features/telemetria/components/DemandaMensualCard.vue'

describe('features/telemetria/components/DemandaMensualCard', () => {
  it('renderiza desglose de franjas Punta y Fuera de Punta con datos completos', () => {
    const wrapper = mount(DemandaMensualCard, {
      props: {
        potenciaContratadaPuntaKw: 100,
        potenciaContratadaFueraPuntaKw: 120,
        potenciaAdquiridaPuntaEnCursoKw: 85,
        potenciaAdquiridaFueraPuntaEnCursoKw: 105,
        ultimaPotenciaAdquiridaPuntaKw: 92,
        ultimaPotenciaAdquiridaFueraPuntaKw: 110,
      },
    })

    expect(wrapper.find('[data-test="franja-punta"]').exists()).toBe(true)
    expect(wrapper.find('[data-test="franja-fuera-punta"]').exists()).toBe(true)

    // Valores en Punta
    expect(wrapper.find('[data-test="contratada-punta"]').text()).toContain('100')
    expect(wrapper.find('[data-test="adquirida-punta"]').text()).toContain('85')
    expect(wrapper.find('[data-test="ultima-adquirida-punta"]').text()).toContain('92')

    // Valores en Fuera de Punta
    expect(wrapper.find('[data-test="contratada-fuera-punta"]').text()).toContain('120')
    expect(wrapper.find('[data-test="adquirida-fuera-punta"]').text()).toContain('105')
    expect(wrapper.find('[data-test="ultima-adquirida-fuera-punta"]').text()).toContain('110')
  })

  it('muestra alerta de exceso cuando la demanda en curso supera a la contratada', () => {
    const wrapper = mount(DemandaMensualCard, {
      props: {
        potenciaContratadaPuntaKw: 100,
        potenciaAdquiridaPuntaEnCursoKw: 118.5,
      },
    })

    const alerta = wrapper.find('[data-test="alerta-exceso-punta"]')
    expect(alerta.exists()).toBe(true)
    expect(alerta.text()).toContain('Exceso')
    expect(alerta.text()).toContain('18.5')
  })

  it('muestra estado informativo cuando no hay potencias contratadas configuradas', () => {
    const wrapper = mount(DemandaMensualCard, {
      props: {
        potenciaContratadaPuntaKw: null,
        potenciaContratadaFueraPuntaKw: null,
        potenciaAdquiridaPuntaEnCursoKw: null,
      },
    })

    expect(wrapper.find('[data-test="estado-sin-contratada"]').exists()).toBe(true)
    expect(wrapper.text()).toContain('Sin potencia contratada declarada')
  })
})
