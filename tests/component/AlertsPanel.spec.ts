import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'

import AlertsPanel from '@/features/telemetria/components/AlertsPanel.vue'
import { alertaValida } from '../fixtures'

describe('features/telemetria/components/AlertsPanel', () => {
  it('muestra estado vacío y badge Sistema Normal sin alertas', () => {
    const wrapper = mount(AlertsPanel, { props: { alertas: [] } })
    expect(wrapper.find('[data-test="contador-normal"]').exists()).toBe(true)
    expect(wrapper.find('[data-test="contador-normal"]').text()).toContain('Sistema Normal')
    expect(wrapper.text()).toContain('Sin alertas activas')
  })

  it('renderiza alertas abiertas con contadores de severidad y badges cromáticos de conductor', async () => {
    const alertaCritica = {
      ...alertaValida,
      id: 1,
      tipo_alerta: 'subtension_critica',
      severidad: 'critica',
      mensaje: 'Fase T cayó a 184.2 V',
      fase: 'T' as const,
      esta_resuelta: false,
    }
    const alertaAdvertencia = {
      ...alertaValida,
      id: 2,
      tipo_alerta: 'factor_potencia',
      severidad: 'advertencia',
      mensaje: 'Factor de potencia 0.82 bajo norma',
      fase: '3F' as const,
      esta_resuelta: false,
    }

    const wrapper = mount(AlertsPanel, {
      props: { alertas: [alertaCritica, alertaAdvertencia] },
    })

    // Contadores en la cabecera
    const contadorCriticas = wrapper.find('[data-test="contador-criticas"]')
    const contadorAdvertencias = wrapper.find('[data-test="contador-advertencias"]')
    expect(contadorCriticas.exists()).toBe(true)
    expect(contadorCriticas.text()).toContain('1')
    expect(contadorAdvertencias.exists()).toBe(true)
    expect(contadorAdvertencias.text()).toContain('1')

    // Badges de conductor
    expect(wrapper.find('[data-test="badge-fase-T"]').exists()).toBe(true)
    expect(wrapper.find('[data-test="badge-fase-3F"]').exists()).toBe(true)

    // Botón de resolución
    const botonResolver = wrapper.find('[data-test="boton-resolver-1"]')
    expect(botonResolver.exists()).toBe(true)
    await botonResolver.trigger('click')
    expect(wrapper.emitted('resolver')).toBeTruthy()
    expect(wrapper.emitted('resolver')?.[0]).toEqual([1])
  })

  it('permite filtrar entre pestañas Activas, Resueltas e Historial Completo', async () => {
    const alertaAbierta = {
      ...alertaValida,
      id: 10,
      mensaje: 'Falla abierta activa',
      esta_resuelta: false,
    }
    const alertaCerrada = {
      ...alertaValida,
      id: 20,
      mensaje: 'Evento resuelto histórico',
      esta_resuelta: true,
    }

    const wrapper = mount(AlertsPanel, {
      props: { alertas: [alertaAbierta, alertaCerrada] },
    })

    // 1. Por defecto pestaña Activas: solo alerta abierta visible
    expect(wrapper.text()).toContain('Falla abierta activa')
    expect(wrapper.text()).not.toContain('Evento resuelto histórico')

    // 2. Clic en pestaña Resueltas
    const tabResueltas = wrapper.find('[data-test="tab-resueltas"]')
    expect(tabResueltas.exists()).toBe(true)
    await tabResueltas.trigger('click')

    expect(wrapper.text()).not.toContain('Falla abierta activa')
    expect(wrapper.text()).toContain('Evento resuelto histórico')
    expect(wrapper.find('[data-test="badge-resuelta"]').exists()).toBe(true)

    // 3. Clic en pestaña Todas
    const tabTodas = wrapper.find('[data-test="tab-todas"]')
    expect(tabTodas.exists()).toBe(true)
    await tabTodas.trigger('click')

    expect(wrapper.text()).toContain('Falla abierta activa')
    expect(wrapper.text()).toContain('Evento resuelto histórico')
  })
})
