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
        estado_ti: 'CORRECTO',
      },
      S: {
        tension_v: 219.8,
        corriente_a: 4.8,
        potencia_activa_w: 1050.0,
        potencia_reactiva_var: -180.0,
        factor_potencia: 0.98,
        angulo_fasorial_grados: -129.5,
        tc_invertido_180: false,
        estado_ti: 'CORRECTO',
      },
      T: {
        tension_v: 221.0,
        corriente_a: 5.0,
        potencia_activa_w: 1080.0,
        potencia_reactiva_var: 200.0,
        factor_potencia: 0.98,
        angulo_fasorial_grados: 122.1,
        tc_invertido_180: false,
        estado_ti: 'CORRECTO',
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

  it('muestra banner de falla cuando una fase tiene estado_ti DUPLICADO', () => {
    const wrapper = mount(DiagramaFasorial, {
      props: {
        diagnostico: {
          ...mockDiagnosticoDirecto,
          fases: {
            ...mockDiagnosticoDirecto.fases,
            R: { ...mockDiagnosticoDirecto.fases.R, estado_ti: 'DUPLICADO' },
          },
        },
      },
    })
    const banner = wrapper.find('[data-test="banner-falla-tis"]')
    expect(banner.exists()).toBe(true)
    const detalles = wrapper.findAll('[data-test="detalle-falla-ti"]')
    expect(detalles.length).toBeGreaterThan(0)
    expect(detalles[0]!.text()).toContain('Canal R')
  })

  it('muestra banner de falla cuando una fase tiene estado_ti DESCONECTADO', () => {
    const wrapper = mount(DiagramaFasorial, {
      props: {
        diagnostico: {
          ...mockDiagnosticoDirecto,
          fases: {
            ...mockDiagnosticoDirecto.fases,
            T: { ...mockDiagnosticoDirecto.fases.T, estado_ti: 'DESCONECTADO' },
          },
        },
      },
    })
    const banner = wrapper.find('[data-test="banner-falla-tis"]')
    expect(banner.exists()).toBe(true)
    expect(banner.text()).toContain(
      'Canal T: sin corriente medida. Si la carga está encendida, avisanos.',
    )
    expect(banner.text()).toContain('No abras el tablero')
  })

  it('NO muestra banner cuando todos los TIs tienen estado_ti CORRECTO', () => {
    const wrapper = mount(DiagramaFasorial, {
      props: { diagnostico: mockDiagnosticoDirecto },
    })
    expect(wrapper.find('[data-test="banner-falla-tis"]').exists()).toBe(false)
  })

  function montar(cambios: Partial<DiagnosticoFasorial>) {
    return mount(DiagramaFasorial, {
      props: { diagnostico: { ...mockDiagnosticoDirecto, ...cambios } },
    })
  }

  it.each([
    ['NO_DETERMINADA', 'Secuencia no determinada'],
    ['INCOMPLETA', 'Secuencia incompleta'],
  ] as const)('con secuencia %s no la presenta como falla ni como correcta', (valor, texto) => {
    const badge = montar({ secuencia_fases: valor }).find('[data-test="badge-secuencia"]')
    expect(badge.text()).toContain(texto)
    expect(badge.classes().join(' ')).not.toMatch(/emerald|red/)
  })

  it.each([
    [false, 'Anomalía en TIs'],
    [null, 'TIs sin determinar'],
    [true, 'TIs sin indicios de anomalía (no verificado)'],
  ])('distingue rotacion_correcta=%s', (valor, texto) => {
    const badge = montar({ rotacion_correcta: valor }).find('[data-test="badge-rotacion"]')
    expect(badge.text()).toContain(texto)
    const clases = badge.classes().join(' ')
    expect(clases).not.toContain('emerald')
    expect(clases.includes('red')).toBe(valor === false)
  })

  it.each([
    ['SIN_DATOS', 'SIN DATOS'],
    ['OTRO_ESTADO', 'NO DETERMINADO'],
    [null, 'NO DETERMINADO'],
  ])('estado_ti %s no cae en NORMAL', (estado_ti, texto) => {
    const wrapper = montar({
      fases: {
        ...mockDiagnosticoDirecto.fases,
        R: { ...mockDiagnosticoDirecto.fases.R, estado_ti, factor_potencia: null },
      },
    })
    const celda = wrapper.find('[data-test="estado-ti-R"]')
    expect(celda.text()).toBe(texto)
    expect(celda.classes().join(' ')).not.toContain('emerald')
    expect(wrapper.find('[data-test="fila-fase-R"]').text()).toContain('—')
  })
})
