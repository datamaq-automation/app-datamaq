import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { obtenerAreasPlanta } from '@/core/services/telemetry'
import LayoutEspacialPanel from '@/features/unifilar/components/LayoutEspacialPanel.vue'

vi.mock('@/core/services/telemetry', () => ({
  obtenerAreasPlanta: vi.fn(),
}))

const obtenerAreasMock = vi.mocked(obtenerAreasPlanta)

describe('features/unifilar/components/LayoutEspacialPanel', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    obtenerAreasMock.mockReset()
    obtenerAreasMock.mockResolvedValue({ planta_id: 'planta-1', superficie_total_m2: 0, areas: [] })
  })

  it('renderiza la cabecera del panel y el conteo de medidores', async () => {
    const wrapper = mount(LayoutEspacialPanel)
    await flushPromises()
    expect(wrapper.find('[data-test="panel-layout-espacial"]').exists()).toBe(true)
    expect(wrapper.text()).toContain('Plano General de Instalaciones')
    expect(wrapper.text()).toContain('Medidores monitoreados')
  })

  it('muestra el conteo de dispositivos activos en planta', async () => {
    const wrapper = mount(LayoutEspacialPanel, { props: { totalDispositivos: 1 } })
    await flushPromises()
    expect(wrapper.text()).toContain('1 activos')
  })

  it('renderiza las áreas devueltas por el backend', async () => {
    obtenerAreasMock.mockResolvedValue({
      planta_id: 'planta-1',
      superficie_total_m2: 12500,
      areas: [
        {
          area_id: 'zona-composicion-durax',
          nombre: 'Composición y Materias Primas',
          superficie_m2: 3200,
          lineas_count: 1,
          dispositivos_activos_count: 2,
          dispositivos_total_count: 2,
          carga_promedio_kw: 150,
          coordenadas_layout: {
            x_porcentaje: 10,
            y_porcentaje: 15,
            ancho_porcentaje: 35,
            alto_porcentaje: 30,
          },
        },
      ],
    })

    const wrapper = mount(LayoutEspacialPanel)
    await flushPromises()

    expect(wrapper.text()).toContain('Composición y Materias Primas')
    expect(wrapper.text()).toContain('2/2 activos')
    expect(wrapper.text()).toContain('150')
  })

  it('muestra "superficie no cargada" cuando el área no tiene superficie_m2 (null)', async () => {
    obtenerAreasMock.mockResolvedValue({
      planta_id: 'planta-1',
      superficie_total_m2: null,
      areas: [
        {
          area_id: 'area-casa-principal',
          nombre: 'Tablero Principal Hogar',
          superficie_m2: null,
          lineas_count: 1,
          dispositivos_activos_count: 1,
          dispositivos_total_count: 1,
          carga_promedio_kw: 5.5,
          coordenadas_layout: {
            x_porcentaje: 10,
            y_porcentaje: 10,
            ancho_porcentaje: 80,
            alto_porcentaje: 80,
          },
        },
      ],
    })

    const wrapper = mount(LayoutEspacialPanel)
    await flushPromises()

    expect(wrapper.text()).toContain('superficie no cargada')
  })

  it('muestra un mensaje de error si falla la carga de áreas', async () => {
    obtenerAreasMock.mockRejectedValue(new Error('Fallo de red'))

    const wrapper = mount(LayoutEspacialPanel)
    await flushPromises()

    expect(wrapper.find('[role="alert"]').text()).toContain('Fallo de red')
  })
})
