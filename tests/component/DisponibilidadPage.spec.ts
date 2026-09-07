import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import DisponibilidadPage from '@/app/views/DisponibilidadPage.vue'
import { useDispositivosStore } from '@/features/telemetria/stores/dispositivos'
import { dispositivoValido } from '../fixtures'

vi.mock('@/core/services/disponibilidadService', () => ({
  obtenerMetricasOEE: vi.fn().mockResolvedValue({
    maquina_id: 'dev-1',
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
  }),
}))

describe('app/views/DisponibilidadPage.vue', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
  })

  it('orquesta la carga inicial del catálogo y renderiza el panel de métricas OEE', async () => {
    const dispositivosStore = useDispositivosStore()
    dispositivosStore.catalogo = [dispositivoValido]
    dispositivosStore.seleccionadoId = 'dev-1'

    const wrapper = mount(DisponibilidadPage)
    await wrapper.vm.$nextTick()

    expect(wrapper.find('#selector-dispositivo').exists()).toBe(true)
    expect(wrapper.findComponent({ name: 'MetricasOeePanel' }).exists()).toBe(true)
  })

  it('permite cambiar el dispositivo seleccionado', async () => {
    const dispositivosStore = useDispositivosStore()
    dispositivosStore.catalogo = [
      dispositivoValido,
      { ...dispositivoValido, id: 'dev-2', nombre: 'Medidor 2' },
    ]
    dispositivosStore.seleccionadoId = 'dev-1'

    const wrapper = mount(DisponibilidadPage)
    await wrapper.vm.$nextTick()

    dispositivosStore.seleccionar('dev-2')
    await wrapper.vm.$nextTick()

    expect(dispositivosStore.seleccionadoId).toBe('dev-2')
  })
})
