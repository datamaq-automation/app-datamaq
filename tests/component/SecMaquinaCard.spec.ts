import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import SecMaquinaCard from '@/features/maquinas/components/SecMaquinaCard.vue'

describe('SecMaquinaCard.vue', () => {
  it('renderiza el valor de SEC y badge de modo dedicado CCM', () => {
    const wrapper = mount(SecMaquinaCard, {
      props: {
        maquinaNombre: 'Cortadora L1',
        sec: 0.25,
        unidadMedida: 'm',
        modoMedicion: 'DEDICADA_SECCIONAL',
        energiaTotalKwh: 50.0,
        energiaProductivaKwh: 40.0,
        energiaNoProductivaKwh: 10.0,
        ratioDesperdicioPct: 20.0,
        regimenMotor: 'PLENA_CARGA',
      },
    })

    expect(wrapper.find('[data-test="card-sec-maquina"]').exists()).toBe(true)
    expect(wrapper.text()).toContain('Cortadora L1')
    expect(wrapper.find('[data-test="valor-sec"]').text()).toBe('0.250')
    expect(wrapper.find('[data-test="badge-modo-ccm"]').exists()).toBe(true)
    expect(wrapper.find('[data-test="badge-modo-tgbt"]').exists()).toBe(false)
    expect(wrapper.find('[data-test="alerta-marcha-vacio"]').exists()).toBe(false)
  })

  it('renderiza badge de desagregación asistida en TGBT y valor nulo', () => {
    const wrapper = mount(SecMaquinaCard, {
      props: {
        maquinaNombre: 'Prensa General',
        sec: null,
        modoMedicion: 'AGREGADA_TGBT',
        energiaTotalKwh: 120.0,
        energiaProductivaKwh: 80.0,
        energiaNoProductivaKwh: 40.0,
        ratioDesperdicioPct: 33.3,
        detalleEstimacion: 'Desagregación asistida en TGBT',
      },
    })

    expect(wrapper.find('[data-test="valor-sec"]').text()).toBe('--')
    expect(wrapper.find('[data-test="badge-modo-tgbt"]').exists()).toBe(true)
    expect(wrapper.text()).toContain('Desagregación asistida en TGBT')
  })

  it('muestra alerta de marcha en vacío y emite consultar-instructivo', async () => {
    const wrapper = mount(SecMaquinaCard, {
      props: {
        maquinaNombre: 'Compresor Tornillo',
        sec: 0.15,
        modoMedicion: 'DEDICADA_SECCIONAL',
        energiaTotalKwh: 30.0,
        energiaProductivaKwh: 10.0,
        energiaNoProductivaKwh: 20.0,
        ratioDesperdicioPct: 66.7,
        regimenMotor: 'VACIO',
      },
    })

    const alerta = wrapper.find('[data-test="alerta-marcha-vacio"]')
    expect(alerta.exists()).toBe(true)

    const btn = wrapper.find('[data-test="btn-abrir-instructivo-vacio"]')
    expect(btn.exists()).toBe(true)
    await btn.trigger('click')

    expect(wrapper.emitted('consultar-instructivo')).toBeTruthy()
    expect(wrapper.emitted('consultar-instructivo')![0]).toEqual(['it-en-03'])
  })

  it('renderiza BadgeMaquinaInferida si esInferida es true', () => {
    const wrapper = mount(SecMaquinaCard, {
      props: {
        maquinaNombre: 'Pulper NILM',
        sec: 0.18,
        modoMedicion: 'AGREGADA_TGBT',
        energiaTotalKwh: 100.0,
        energiaProductivaKwh: 80.0,
        energiaNoProductivaKwh: 20.0,
        ratioDesperdicioPct: 20.0,
        esInferida: true,
        confianzaInferida: 'alta',
      },
    })

    const badge = wrapper.find('[data-test="badge-maquina-inferida"]')
    expect(badge.exists()).toBe(true)
    expect(badge.text()).toContain('Nueva máquina detectada por telemetría')
  })
})
