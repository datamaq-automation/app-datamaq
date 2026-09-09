import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'

import DiagramaFasorial from '@/features/telemetria/components/DiagramaFasorial.vue'
import type { DiagnosticoFasorial } from '@/core/schemas/diagnosticoFasorial'

describe('DiagramaFasorial.vue', () => {
  const mockDiagnosticoDirecto: DiagnosticoFasorial = {
    dispositivo_id: '3564-uid',
    secuencia_fases: 'DIRECTA',
    rotacion_correcta: true,
    fases: {
      R: {
        tension_v: 220.5,
        corriente_a: 5.2,
        potencia_activa_w: 1100.0,
        potencia_reactiva_var: 150.0,
        factor_potencia: 0.99,
        angulo_fasorial_grados: 7.8,
        tc_invertido_180: false,
      },
      S: {
        tension_v: 219.8,
        corriente_a: 4.8,
        potencia_activa_w: 1050.0,
        potencia_reactiva_var: -180.0,
        factor_potencia: 0.98,
        angulo_fasorial_grados: -129.5,
        tc_invertido_180: false,
      },
      T: {
        tension_v: 221.0,
        corriente_a: 5.0,
        potencia_activa_w: 1080.0,
        potencia_reactiva_var: 200.0,
        factor_potencia: 0.98,
        angulo_fasorial_grados: 122.1,
        tc_invertido_180: false,
      },
    },
    alertas_fasoriales: ['Secuencia de fases correcta (R-S-T)', 'Fase T: Polaridad de TC correcta'],
  }

  it('renderiza la rosa de fasores SVG y los vectores de las fases R, S, T', () => {
    const wrapper = mount(DiagramaFasorial, {
      props: { diagnostico: mockDiagnosticoDirecto },
    })

    expect(wrapper.find('[data-test="card-diagnostico-fasorial"]').exists()).toBe(true)
    expect(wrapper.find('svg.rosa-fasores').exists()).toBe(true)
    expect(wrapper.find('[data-test="fasor-v-r"]').exists()).toBe(true)
    expect(wrapper.find('[data-test="fasor-v-s"]').exists()).toBe(true)
    expect(wrapper.find('[data-test="fasor-v-t"]').exists()).toBe(true)
  })

  it('muestra badge de Secuencia Directa cuando la rotación es correcta', () => {
    const wrapper = mount(DiagramaFasorial, {
      props: { diagnostico: mockDiagnosticoDirecto },
    })

    const badge = wrapper.find('[data-test="badge-secuencia"]')
    expect(badge.exists()).toBe(true)
    expect(badge.text()).toContain('Secuencia Directa')
  })

  it('muestra alerta de Secuencia Inversa cuando rotacion_correcta es false', () => {
    const inverso: DiagnosticoFasorial = {
      ...mockDiagnosticoDirecto,
      secuencia_fases: 'INVERSA',
      rotacion_correcta: false,
    }
    const wrapper = mount(DiagramaFasorial, {
      props: { diagnostico: inverso },
    })

    const badge = wrapper.find('[data-test="badge-secuencia"]')
    expect(badge.text()).toContain('Secuencia Inversa')
  })

  it('muestra advertencia de TC invertido cuando tc_invertido_180 es true', () => {
    const conTcInvertido: DiagnosticoFasorial = {
      ...mockDiagnosticoDirecto,
      fases: {
        ...mockDiagnosticoDirecto.fases,
        R: {
          ...mockDiagnosticoDirecto.fases.R,
          tc_invertido_180: true,
        },
      },
    }
    const wrapper = mount(DiagramaFasorial, {
      props: { diagnostico: conTcInvertido },
    })

    const alertaTc = wrapper.find('[data-test="alerta-tc-invertido"]')
    expect(alertaTc.exists()).toBe(true)
    expect(alertaTc.text()).toContain('Fase R')
  })

  it('renderiza la lista de alertas fasoriales provistas por el backend', () => {
    const wrapper = mount(DiagramaFasorial, {
      props: { diagnostico: mockDiagnosticoDirecto },
    })

    const alertas = wrapper.findAll('[data-test="item-alerta-fasorial"]')
    expect(alertas.length).toBe(2)
    expect(alertas[0]!.text()).toContain('Secuencia de fases correcta')
  })
})
