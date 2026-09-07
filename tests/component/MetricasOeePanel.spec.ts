import { beforeEach, describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import MetricasOeePanel from '@/features/disponibilidad/components/MetricasOeePanel.vue'
import OeeGauge from '@/features/disponibilidad/components/OeeGauge.vue'
import * as service from '@/core/services/disponibilidadService'
import type { MetricasOEEResponse } from '@/core/types/disponibilidad'

vi.mock('@/core/services/disponibilidadService', () => ({
  obtenerMetricasOEE: vi.fn(),
}))

const mockMetricas: MetricasOEEResponse = {
  maquina_id: 'maq-prensa-01',
  periodo_inicio: '2026-08-31T11:15:00Z',
  periodo_fin: '2026-09-07T11:15:00Z',
  tiempo_total_segundos: 604800.0,
  tiempo_marcha_segundos: 423360.0,
  tiempo_parada_programada_segundos: 86400.0,
  tiempo_parada_no_programada_segundos: 95040.0,
  disponibilidad_oee_porcentaje: 88.5,
  mtbf_horas: 46.8,
  mttr_horas: 10.5,
  cantidad_paradas_no_programadas: 4,
  cantidad_paradas_programadas: 2,
  cantidad_ciclos_marcha: 6,
}

describe('features/disponibilidad/components/MetricasOeePanel.vue', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
  })

  it('muestra estado de carga inicialmente y luego renderiza métricas', async () => {
    let resolvePromise: (val: MetricasOEEResponse) => void = () => {}
    const p = new Promise<MetricasOEEResponse>((resolve) => {
      resolvePromise = resolve
    })
    vi.mocked(service.obtenerMetricasOEE).mockReturnValueOnce(p)

    const wrapper = mount(MetricasOeePanel, {
      props: { maquinaId: 'maq-prensa-01' },
    })
    await wrapper.vm.$nextTick()

    expect(wrapper.find('[data-test="oee-cargando"]').exists()).toBe(true)

    resolvePromise(mockMetricas)
    await p
    await wrapper.vm.$nextTick()
    await wrapper.vm.$nextTick()

    expect(wrapper.find('[data-test="oee-cargando"]').exists()).toBe(false)
    expect(wrapper.find('[data-test="oee-gauge"]').exists()).toBe(true)
    expect(wrapper.find('[data-test="kpi-cards-oee"]').exists()).toBe(true)
    expect(wrapper.find('[data-test="desglose-tiempos-bar"]').exists()).toBe(true)
    expect(wrapper.text()).toContain('88.5%')
    expect(wrapper.text()).toContain('46.8 h')
  })

  it('permite cambiar el rango de días y recarga datos', async () => {
    vi.mocked(service.obtenerMetricasOEE).mockResolvedValue(mockMetricas)

    const wrapper = mount(MetricasOeePanel, {
      props: { maquinaId: 'maq-prensa-01' },
    })

    await wrapper.vm.$nextTick()
    await wrapper.vm.$nextTick()

    expect(service.obtenerMetricasOEE).toHaveBeenCalledWith('maq-prensa-01', { dias: 7 })

    const btn15d = wrapper.find('[data-test="btn-dias-15"]')
    expect(btn15d.exists()).toBe(true)
    await btn15d.trigger('click')

    expect(service.obtenerMetricasOEE).toHaveBeenCalledWith('maq-prensa-01', { dias: 15 })
  })
})

describe('features/disponibilidad/components/OeeGauge.vue', () => {
  it('asigna clase y badge Clase Mundial para >= 85%', () => {
    const wrapper = mount(OeeGauge, {
      props: { porcentaje: 89.2 },
    })
    expect(wrapper.find('[data-test="oee-badge-normativo"]').text()).toBe('Clase Mundial')
  })

  it('asigna clase y badge Aceptable para 70-84%', () => {
    const wrapper = mount(OeeGauge, {
      props: { porcentaje: 74.5 },
    })
    expect(wrapper.find('[data-test="oee-badge-normativo"]').text()).toBe('Aceptable')
  })

  it('asigna clase y badge Crítico para < 70%', () => {
    const wrapper = mount(OeeGauge, {
      props: { porcentaje: 55.0 },
    })
    expect(wrapper.find('[data-test="oee-badge-normativo"]').text()).toBe('Crítico')
  })
})
