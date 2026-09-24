import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import NavegacionVentanaTemporal from '@/features/telemetria/components/NavegacionVentanaTemporal.vue'

const HORA_MS = 3_600_000
const AHORA = new Date('2026-09-24T12:00:00Z')

describe('features/telemetria/components/NavegacionVentanaTemporal', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(AHORA)
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('en vivo: indicador "En vivo", ▶ deshabilitado y sin botón "Ahora"', () => {
    const wrapper = mount(NavegacionVentanaTemporal, {
      props: { hasta: null, rangoHoras: 8, datosDesde: null },
    })
    const indicador = wrapper.find('[data-test="indicador-modo"]')
    expect(indicador.text()).toContain('En vivo')
    expect(indicador.attributes('role')).toBe('status')
    expect(wrapper.find('[data-test="btn-periodo-siguiente"]').attributes('disabled')).toBeDefined()
    expect(
      wrapper.find('[data-test="btn-periodo-anterior"]').attributes('disabled'),
    ).toBeUndefined()
    expect(wrapper.find('[data-test="btn-volver-ahora"]').exists()).toBe(false)
  })

  it('en histórico: indicador "Histórico", ▶ habilitado y "Ahora" visible que emite volverAhora', async () => {
    const wrapper = mount(NavegacionVentanaTemporal, {
      props: { hasta: new Date(AHORA.getTime() - 8 * HORA_MS), rangoHoras: 8, datosDesde: null },
    })
    expect(wrapper.find('[data-test="indicador-modo"]').text()).toContain('Histórico')
    expect(
      wrapper.find('[data-test="btn-periodo-siguiente"]').attributes('disabled'),
    ).toBeUndefined()

    await wrapper.find('[data-test="btn-volver-ahora"]').trigger('click')
    expect(wrapper.emitted('volverAhora')).toHaveLength(1)
  })

  it('emite desplazar con la dirección de cada flecha', async () => {
    const wrapper = mount(NavegacionVentanaTemporal, {
      props: { hasta: new Date(AHORA.getTime() - 8 * HORA_MS), rangoHoras: 8, datosDesde: null },
    })
    await wrapper.find('[data-test="btn-periodo-anterior"]').trigger('click')
    await wrapper.find('[data-test="btn-periodo-siguiente"]').trigger('click')
    expect(wrapper.emitted('desplazar')).toEqual([['anterior'], ['siguiente']])
  })

  it('deshabilita ◀ exactamente en el borde de datosDesde y explica el motivo', async () => {
    const hasta = new Date(AHORA.getTime() - 8 * HORA_MS)
    const borde = new Date(hasta.getTime() - 8 * HORA_MS)
    const wrapper = mount(NavegacionVentanaTemporal, {
      props: { hasta, rangoHoras: 8, datosDesde: borde },
    })
    const anterior = wrapper.find('[data-test="btn-periodo-anterior"]')
    expect(anterior.attributes('disabled')).toBeDefined()
    expect(anterior.attributes('title')).toContain('retención')

    await anterior.trigger('click')
    expect(wrapper.emitted('desplazar')).toBeUndefined()

    await wrapper.setProps({ datosDesde: new Date(borde.getTime() - 1) })
    expect(
      wrapper.find('[data-test="btn-periodo-anterior"]').attributes('disabled'),
    ).toBeUndefined()
  })

  it('los botones de flecha tienen nombre accesible', () => {
    const wrapper = mount(NavegacionVentanaTemporal, {
      props: { hasta: null, rangoHoras: 24, datosDesde: null },
    })
    expect(wrapper.find('[data-test="btn-periodo-anterior"]').attributes('aria-label')).toBe(
      'Período anterior',
    )
    expect(wrapper.find('[data-test="btn-periodo-siguiente"]').attributes('aria-label')).toBe(
      'Período siguiente',
    )
  })
})
