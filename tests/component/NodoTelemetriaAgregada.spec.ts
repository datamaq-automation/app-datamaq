import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'

import type { NodoResumen } from '@/core/types/plantaUnifilar'
import NodoTelemetriaAgregada from '@/features/telemetria/components/NodoTelemetriaAgregada.vue'

const faseAgregada = {
  voltage_V: 7808.8,
  current_A: 12.3,
  net_active_power_W: 150000,
  net_reactive_power_VAR: -8200,
  net_apparent_power_VA: 150224,
  power_factor: 0.998,
  desbalance_tension_pct: 0.45,
}

const resumenMtLinea: NodoResumen = {
  planta_id: 'planta-1',
  nodo_id: 'node-beta-acometida-mt',
  es_virtual: true,
  dispositivos_ids: ['dev-1', 'dev-2'],
  potencia_activa_total_w: 15234,
  potencia_reactiva_total_var: -820,
  potencia_aparente_total_va: 15256,
  factor_desplazamiento_total: 0.998,
  dispositivos_sin_dato: [],
  nivel_tension: 'MT',
  tension_nominal_V: 13200,
  tension_nominal_fase_V: 7621.02,
  magnitud_tension_canonica: 'LINEA',
  agregado_por_fase: {
    fase_r: faseAgregada,
    fase_s: faseAgregada,
    fase_t: faseAgregada,
    tension_linea_rs_V: 13525.2,
    tension_linea_st_V: 13490.0,
    tension_linea_tr_V: 13510.0,
  },
}

/** El detalle arranca cerrado en la vista de planta: estos tests miran su contenido. */
const DETALLE = { detalleAbierto: true }

describe('features/telemetria/components/NodoTelemetriaAgregada', () => {
  it('en LINEA muestra pares R-S / S-T / T-R y las tensiones compuestas', () => {
    const wrapper = mount(NodoTelemetriaAgregada, {
      props: {
        ...DETALLE,
        resumenNodo: resumenMtLinea,
        nombreNodo: 'Acometida MT',
      },
    })

    expect(wrapper.get('[data-test="nodo-fase-r"]').text()).toBe('R-S')
    expect(wrapper.get('[data-test="nodo-fase-s"]').text()).toBe('S-T')
    expect(wrapper.get('[data-test="nodo-fase-t"]').text()).toBe('T-R')

    expect(wrapper.get('[data-test="nodo-fase-r-tension"]').text()).toBe('13525.2 V')
    expect(wrapper.get('[data-test="nodo-fase-s-tension"]').text()).toBe('13490.0 V')
    expect(wrapper.get('[data-test="nodo-fase-t-tension"]').text()).toBe('13510.0 V')
  })

  it('en LINEA muestra badge MT con el nominal de línea (13.2 kV)', () => {
    const wrapper = mount(NodoTelemetriaAgregada, {
      props: {
        ...DETALLE,
        resumenNodo: resumenMtLinea,
        nombreNodo: 'Acometida MT',
      },
    })

    const badge = wrapper.get('[data-test="badge-nivel-tension-nodo"]')
    expect(badge.text()).toContain('MT (13.2 kV)')
  })

  it('sin magnitud canonica conserva etiquetas R / S / T y tension fase-neutro', () => {
    const resumenLegacy: NodoResumen = {
      ...resumenMtLinea,
      magnitud_tension_canonica: undefined,
    }
    const wrapper = mount(NodoTelemetriaAgregada, {
      props: {
        ...DETALLE,
        resumenNodo: resumenLegacy,
        nombreNodo: 'Acometida MT',
      },
    })

    expect(wrapper.get('[data-test="nodo-fase-r"]').text()).toBe('R')
    expect(wrapper.get('[data-test="nodo-fase-r-tension"]').text()).toBe('7808.8 V')
  })

  it('Caso A: nodo inductivo normal renderiza recomendación de banco y justificación', () => {
    const resumenConBanco: NodoResumen = {
      ...resumenMtLinea,
      compensacion_historica: {
        periodo_dias: 30,
        fecha_calculo: '2026-10-01T12:00:00Z',
        potencia_reactiva_promedio_kvar: 42.5,
        potencia_reactiva_max_kvar: 85.0,
        potencia_reactiva_min_kvar: 12.0,
        factor_potencia_promedio: 0.88,
        banco_recomendado: {
          tipo: 'banco',
          potencia_kvar: 50.0,
          tension_instalacion_v: 13200.0,
          justificacion: 'Compensación estimada para alcanzar FP 0.96 con Q_max=85.0 kVAr',
        },
        sobrecompensacion_sostenida: false,
      },
    }

    const wrapper = mount(NodoTelemetriaAgregada, {
      props: {
        ...DETALLE,
        resumenNodo: resumenConBanco,
        nombreNodo: 'Acometida MT',
      },
    })

    expect(wrapper.find('[data-test="alerta-sobrecompensacion"]').exists()).toBe(false)
    const bancoElem = wrapper.get('[data-test="banco-recomendado"]')
    expect(bancoElem.text()).toContain('50.00 kVAR @ 13.2 kV')
    expect(bancoElem.text()).toContain(
      'Compensación estimada para alcanzar FP 0.96 con Q_max=85.0 kVAr',
    )
    expect(wrapper.text()).toContain('Histórico 30 días')
  })

  it('Caso B: nodo con sobrecompensacion_sostenida renderiza advertencia e inhibe recomendación de banco', () => {
    const resumenSobrecompensado: NodoResumen = {
      ...resumenMtLinea,
      compensacion_historica: {
        periodo_dias: 30,
        fecha_calculo: '2026-10-01T12:00:00Z',
        potencia_reactiva_promedio_kvar: -15.2,
        potencia_reactiva_max_kvar: -2.0,
        potencia_reactiva_min_kvar: -35.0,
        factor_potencia_promedio: 0.91,
        banco_recomendado: null,
        sobrecompensacion_sostenida: true,
      },
    }

    const wrapper = mount(NodoTelemetriaAgregada, {
      props: {
        ...DETALLE,
        resumenNodo: resumenSobrecompensado,
        nombreNodo: 'Acometida MT',
      },
    })

    const alerta = wrapper.get('[data-test="alerta-sobrecompensacion"]')
    expect(alerta.text()).toContain('Sobrecompensación Reactiva Sostenida (Régimen Capacitivo)')
    expect(alerta.text()).toContain(
      'Banco de capacitores sobredimensionado o con pasos encendidos en vacío.',
    )
    expect(wrapper.find('[data-test="banco-recomendado"]').exists()).toBe(false)
  })

  it('Caso C: nodo óptimo sin sobrecompensación ni banco renderiza parámetros en norma sin alerta ni banco', () => {
    const resumenOptimo: NodoResumen = {
      ...resumenMtLinea,
      compensacion_historica: {
        periodo_dias: 30,
        fecha_calculo: '2026-10-01T12:00:00Z',
        potencia_reactiva_promedio_kvar: 5.0,
        potencia_reactiva_max_kvar: 10.0,
        potencia_reactiva_min_kvar: 1.0,
        factor_potencia_promedio: 0.98,
        banco_recomendado: null,
        sobrecompensacion_sostenida: false,
      },
    }

    const wrapper = mount(NodoTelemetriaAgregada, {
      props: {
        ...DETALLE,
        resumenNodo: resumenOptimo,
        nombreNodo: 'Acometida MT',
      },
    })

    expect(wrapper.find('[data-test="alerta-sobrecompensacion"]').exists()).toBe(false)
    expect(wrapper.find('[data-test="banco-recomendado"]').exists()).toBe(false)
    expect(wrapper.text()).toContain('Histórico 30 días')
    expect(wrapper.text()).toContain('5.00 kVAR')
  })
})
