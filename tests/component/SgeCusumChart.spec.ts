import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import SgeCusumChart from '@/features/telemetria/components/SgeCusumChart.vue'

describe('SgeCusumChart.vue', () => {
  it('renderiza resumen de mejora continua y puntos CUSUM', () => {
    const wrapper = mount(SgeCusumChart, {
      props: {
        lineaBaseNombre: 'Línea Base Usina 2026',
        ahorroTotalKwh: 45.5,
        ahorroPorcentual: 0.125,
        esMejora: true,
        detalle: 'Mejora continua del 12.5% frente a la base.',
        puntosCusum: [
          {
            fecha: 'Semana 1',
            energiaRealKwh: 100.0,
            energiaEsperadaKwh: 120.0,
            ahorroKwh: 20.0,
            cusumAcumuladoKwh: 20.0,
          },
          {
            fecha: 'Semana 2',
            energiaRealKwh: 95.0,
            energiaEsperadaKwh: 120.5,
            ahorroKwh: 25.5,
            cusumAcumuladoKwh: 45.5,
          },
        ],
      },
    })

    expect(wrapper.find('[data-test="card-cusum-chart"]').exists()).toBe(true)
    expect(wrapper.text()).toContain('Línea Base Usina 2026')
    expect(wrapper.find('[data-test="badge-mejora"]').text()).toBe('Mejora Continua SGE')
    expect(wrapper.find('[data-test="ahorro-kwh"]').text()).toContain('+45.5')
    expect(wrapper.find('[data-test="ahorro-pct"]').text()).toContain('(12.5%)')
    expect(wrapper.findAll('[data-test="fila-punto-cusum"]')).toHaveLength(2)
  })

  it('renderiza desvío energético cuando esMejora es false', () => {
    const wrapper = mount(SgeCusumChart, {
      props: {
        lineaBaseNombre: 'Línea Base Usina 2026',
        ahorroTotalKwh: -30.0,
        ahorroPorcentual: -0.08,
        esMejora: false,
        detalle: 'Sobreconsumo detectado en el período.',
      },
    })

    expect(wrapper.find('[data-test="badge-sobreconsumo"]').text()).toBe('Desvío Energético')
    expect(wrapper.find('[data-test="ahorro-kwh"]').text()).toContain('-30.0')
  })
})
