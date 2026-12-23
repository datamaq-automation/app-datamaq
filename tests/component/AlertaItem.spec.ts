import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import AlertaItem from '@/features/telemetria/components/AlertaItem.vue'
import type { Alerta } from '@/core/types/alerta'

const baseAlerta: Alerta = {
  id: 10,
  dispositivo_id: 'test-device-01',
  tipo_alerta: 'VOLTAJE_ALTO',
  severidad: 'warning',
  mensaje: 'Tensión elevada',
  esta_resuelta: false,
  disparada_en: '2026-09-07T10:00:00Z',
  resuelta_en: null,
  fase: 'R',
}

describe('features/telemetria/components/AlertaItem.vue', () => {
  it('renderiza correctamente el mensaje y el badge de tipo', () => {
    const wrapper = mount(AlertaItem, {
      props: { alerta: baseAlerta },
    })

    expect(wrapper.text()).toContain('Tensión elevada')
    expect(wrapper.text()).toContain('VOLTAJE ALTO')
    expect(wrapper.find('[data-test="badge-fase-R"]').exists()).toBe(true)
  })

  it('muestra la acción recomendada para cruce de TI en fase', () => {
    const alertaCruce: Alerta = {
      ...baseAlerta,
      id: 11,
      tipo_alerta: 'CRUCE_TI_FASE',
      severidad: 'critical',
      fase: 'L1',
      mensaje: 'Factor de potencia negativo en L1 (-0.25)',
    }

    const wrapper = mount(AlertaItem, {
      props: { alerta: alertaCruce },
    })

    const accion = wrapper.find('[data-test="accion-recomendada"]')
    expect(accion.exists()).toBe(true)
    expect(accion.text()).toContain('No abras el tablero')
    expect(wrapper.find('[data-test="badge-fase-R"]').exists()).toBe(true)
  })

  it.each([
    ['TI_DESCONECTADO', false],
    ['BAJA_TENSION', true],
  ])('resuelta, en %s muestra las notas: %s', (tipo_alerta, visible) => {
    const observaciones = 'Nota del servidor'
    const wrapper = mount(AlertaItem, {
      props: { alerta: { ...baseAlerta, tipo_alerta, esta_resuelta: true, observaciones } },
    })
    expect(wrapper.text().includes(observaciones)).toBe(visible)
  })

  it('muestra la acción recomendada para desbalance de corriente crítico', () => {
    const alertaDesbalance: Alerta = {
      ...baseAlerta,
      id: 12,
      tipo_alerta: 'DESBALANCE_CORRIENTE_CRITICAL',
      severidad: 'critical',
      mensaje: 'Desbalance del 43%',
    }

    const wrapper = mount(AlertaItem, {
      props: { alerta: alertaDesbalance },
    })

    const accion = wrapper.find('[data-test="accion-recomendada"]')
    expect(accion.exists()).toBe(true)
    expect(accion.text()).toContain('Desbalance crítico (>40%)')
  })

  it('emite el evento resolver al pulsar el botón', async () => {
    const wrapper = mount(AlertaItem, {
      props: { alerta: baseAlerta },
    })

    const btnResolver = wrapper.find('[data-test="boton-resolver-10"]')
    expect(btnResolver.exists()).toBe(true)
    await btnResolver.trigger('click')

    expect(wrapper.emitted('resolver')).toBeTruthy()
    expect(wrapper.emitted('resolver')?.[0]).toEqual([10])
  })
})
