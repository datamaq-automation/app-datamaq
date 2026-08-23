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

  it('renderiza telemetría física, duración y observaciones cuando están presentes', async () => {
    const alertaConDetalle = {
      ...alertaValida,
      id: 5,
      tipo_alerta: 'baja_tension',
      severidad: 'critica',
      mensaje: 'Baja tensión en Fase T',
      fase: 'T' as const,
      valor_medido: 184.2,
      valor_umbral: 190.0,
      unidad: 'V',
      esta_resuelta: true,
      duracion_segundos: 2090,
      observaciones: 'Se balanceó la carga del tablero',
    }

    const wrapper = mount(AlertsPanel, {
      props: { alertas: [alertaConDetalle] },
    })

    // Clic en Resueltas
    await wrapper.find('[data-test="tab-resueltas"]').trigger('click')

    // Telemetría de disparo
    expect(wrapper.text()).toContain('184.2')
    expect(wrapper.text()).toContain('190')
    // Observaciones
    expect(wrapper.text()).toContain('Se balanceó la carga del tablero')
    // Duración
    expect(wrapper.text()).toContain('Duración')
    expect(wrapper.text()).toContain('34m 50s')
  })

  it('cubre todas las ramas de fases R, S, N, TOTAL y formatos de duración', async () => {
    const alertas = [
      {
        ...alertaValida,
        id: 101,
        fase: 'R' as const,
        tipo_alerta: 'subtension_r',
        severidad: 'alta',
        esta_resuelta: true,
        duracion_segundos: 45,
      },
      {
        ...alertaValida,
        id: 102,
        fase: 'S' as const,
        tipo_alerta: 'sobretension_s',
        severidad: 'media',
        esta_resuelta: true,
        duracion_segundos: 300,
      },
      {
        ...alertaValida,
        id: 103,
        fase: 'N' as const,
        tipo_alerta: 'retorno_n',
        severidad: 'info',
        esta_resuelta: true,
        duracion_segundos: 7300,
      },
      {
        ...alertaValida,
        id: 104,
        fase: 'TOTAL' as const,
        tipo_alerta: 'corte_general',
        severidad: 'baja',
        esta_resuelta: true,
        duracion_segundos: 7200,
      },
      {
        ...alertaValida,
        id: 105,
        fase: null,
        tipo_alerta: 'comunicacion_perdida',
        mensaje: 'Sin conexión',
        severidad: 'otra',
        esta_resuelta: true,
        duracion_segundos: 0,
      },
    ]

    const wrapper = mount(AlertsPanel, {
      props: { alertas },
    })

    // Ir a pestaña Todas
    await wrapper.find('[data-test="tab-todas"]').trigger('click')

    expect(wrapper.find('[data-test="badge-fase-R"]').exists()).toBe(true)
    expect(wrapper.find('[data-test="badge-fase-S"]').exists()).toBe(true)
    expect(wrapper.find('[data-test="badge-fase-N"]').exists()).toBe(true)
    expect(wrapper.find('[data-test="badge-fase-3F"]').exists()).toBe(true)

    // Formateo de duración
    expect(wrapper.text()).toContain('45s')
    expect(wrapper.text()).toContain('5m')
    expect(wrapper.text()).toContain('2h 1m')
    expect(wrapper.text()).toContain('2h')
  })
})
