import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it } from 'vitest'

import type { ItemAtribucion } from '@/core/types/cargas'
import CargasDonutChart from '@/features/analisis-cargas/components/CargasDonutChart.vue'
import { useCargasStore } from '@/features/analisis-cargas/stores/cargas'
import CargasView from '@/features/analisis-cargas/views/CargasView.vue'

const item = (carga_id: string | null, nombre: string, porcentaje: number): ItemAtribucion => ({
  carga_id,
  nombre,
  energia_kwh: porcentaje,
  porcentaje,
  intervalos: 1,
  confianza_media: 0.9,
})
const ITEMS = [item('c1', 'Heladera', 40), item(null, 'No atribuido', 60)]

describe('desglose de consumo', () => {
  beforeEach(() => setActivePinia(createPinia()))

  it('el consumo no atribuido se cuenta una sola vez: los porcentajes suman 100', () => {
    const wrapper = mount(CargasDonutChart, {
      props: { items: ITEMS, residualKwh: 60, residualPorcentaje: 60, totalKwh: 100 },
    })
    const porcentajes = [...wrapper.text().matchAll(/([\d.]+)%/g)].map((m) => Number(m[1]))
    expect(porcentajes.reduce((a, b) => a + b, 0)).toBe(100)
  })

  it('sin residual informado, el ítem no atribuido se sigue mostrando', () => {
    const wrapper = mount(CargasDonutChart, {
      props: { items: ITEMS, residualKwh: null, residualPorcentaje: null, totalKwh: 100 },
    })
    expect(wrapper.text()).toContain('No atribuido')
  })

  it('solo cuenta como aparatos los del catálogo', () => {
    const store = useCargasStore()
    store.atribucion = {
      device_id: 'd1',
      energia_total_kwh: 100,
      energia_atribuida_kwh: 40,
      residual_kwh: 60,
      residual_porcentaje: 60,
      items: ITEMS,
    } as never
    const wrapper = mount(CargasView, { props: { deviceId: 'd1' } })
    expect(wrapper.text()).toContain('Explicada por 1 aparato')
  })

  it('el título coincide con el menú y no usa jerga', () => {
    const wrapper = mount(CargasView)
    expect(wrapper.get('h1').text()).toBe('Desglose de consumo')
    expect(wrapper.text()).not.toMatch(/Residual Honesto|determinista/i)
  })

  it('las pestañas informan cuál está activa', async () => {
    const wrapper = mount(CargasView)
    const pestanas = wrapper.findAll('[role="tablist"] [role="tab"]')
    expect(pestanas.map((p) => p.attributes('aria-selected'))).toEqual(['true', 'false', 'false'])
    await pestanas[1]!.trigger('click')
    expect(pestanas[1]!.attributes('aria-selected')).toBe('true')
    expect(wrapper.get('[role="tabpanel"]').attributes('aria-labelledby')).toBe(
      pestanas[1]!.attributes('id'),
    )
  })
})
