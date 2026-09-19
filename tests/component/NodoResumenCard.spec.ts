import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'

import NodoResumenCard from '@/features/telemetria/components/NodoResumenCard.vue'
import type { NodoResumen } from '@/core/types/plantaUnifilar'

const resumenValido: NodoResumen = {
  planta_id: 'planta-1',
  nodo_id: 'nodo-total-planta',
  es_virtual: true,
  dispositivos_ids: ['dev-101', 'dev-102'],
  potencia_activa_total_w: 15234,
  potencia_reactiva_total_var: -820,
  potencia_aparente_total_va: 15256,
  factor_desplazamiento_total: 0.998,
  dispositivos_sin_dato: [],
}

describe('features/telemetria/components/NodoResumenCard', () => {
  it('muestra las magnitudes agregadas y la cantidad de dispositivos', () => {
    const wrapper = mount(NodoResumenCard, {
      props: { resumen: resumenValido, nombreNodo: 'Total Planta' },
    })

    expect(wrapper.get('[data-test="nombre-nodo"]').text()).toBe('Total Planta')
    expect(wrapper.get('[data-test="badge-cantidad-dispositivos"]').text()).toContain('2')
    expect(wrapper.get('[data-test="kpi-potencia-activa-nodo"]').text()).toBe('15.23 kW')
    expect(wrapper.get('[data-test="kpi-cos-phi-agregado"]').text()).toBe('1.00')
  })

  it('nunca rotula el cos φ agregado como "Factor de Potencia"', () => {
    const wrapper = mount(NodoResumenCard, {
      props: { resumen: resumenValido, nombreNodo: 'Total Planta' },
    })

    expect(wrapper.text()).not.toContain('Factor de Potencia')
    expect(wrapper.text()).toContain('cos φ agregado')
  })

  it('avisa cuando hay dispositivos del nodo sin dato reciente', () => {
    const resumenParcial: NodoResumen = {
      ...resumenValido,
      dispositivos_sin_dato: ['dev-102'],
    }
    const wrapper = mount(NodoResumenCard, {
      props: { resumen: resumenParcial, nombreNodo: 'Total Planta' },
    })

    const aviso = wrapper.find('[data-test="aviso-dispositivos-sin-dato"]')
    expect(aviso.exists()).toBe(true)
    expect(aviso.text()).toContain('1 de 2')
  })

  it('no muestra el aviso de datos faltantes cuando todos los dispositivos reportan', () => {
    const wrapper = mount(NodoResumenCard, {
      props: { resumen: resumenValido, nombreNodo: 'Total Planta' },
    })

    expect(wrapper.find('[data-test="aviso-dispositivos-sin-dato"]').exists()).toBe(false)
  })

  it('muestra guiones cuando el resumen todavía no cargó (null)', () => {
    const wrapper = mount(NodoResumenCard, {
      props: { resumen: null, nombreNodo: 'Total Planta' },
    })

    expect(wrapper.get('[data-test="kpi-potencia-activa-nodo"]').text()).toBe('—')
    expect(wrapper.get('[data-test="badge-cantidad-dispositivos"]').text()).toContain('0')
  })

  it('muestra un banner de error en vez del aviso de datos faltantes cuando falló la carga', () => {
    const wrapper = mount(NodoResumenCard, {
      props: { resumen: null, nombreNodo: 'Total Planta', error: 'nodo inexistente' },
    })

    const error = wrapper.get('[data-test="error-resumen-nodo"]')
    expect(error.text()).toContain('nodo inexistente')
    expect(wrapper.find('[data-test="aviso-dispositivos-sin-dato"]').exists()).toBe(false)
  })

  it('muestra un esqueleto de carga cuando cargando es true y no hay error', () => {
    const wrapper = mount(NodoResumenCard, {
      props: { resumen: null, nombreNodo: 'Total Planta', cargando: true },
    })

    expect(wrapper.find('[data-test="cargando-resumen-nodo"]').exists()).toBe(true)
    expect(wrapper.find('[data-test="error-resumen-nodo"]').exists()).toBe(false)
  })

  it('el error tiene prioridad visual sobre el estado de carga', () => {
    const wrapper = mount(NodoResumenCard, {
      props: { resumen: null, nombreNodo: 'Total Planta', cargando: true, error: 'falló' },
    })

    expect(wrapper.find('[data-test="error-resumen-nodo"]').exists()).toBe(true)
    expect(wrapper.find('[data-test="cargando-resumen-nodo"]').exists()).toBe(false)
  })
})
