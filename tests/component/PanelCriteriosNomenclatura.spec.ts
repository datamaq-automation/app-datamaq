import { mount, flushPromises } from '@vue/test-utils'
import { describe, expect, it, vi, beforeEach } from 'vitest'
import PanelCriteriosNomenclatura from '@/shared/ui/nodo/PanelCriteriosNomenclatura.vue'

let mockFetch: ReturnType<typeof vi.fn>

vi.mock('@/shared/services/nodosService', () => ({
  fetchNodoConCriterios: vi.fn(() => mockFetch()),
}))

beforeEach(() => {
  mockFetch = vi.fn()
})

describe('PanelCriteriosNomenclatura.vue', () => {
  const nodoValido = {
    id: 'node-test',
    nombre: 'Nodo Test',
    tipo: 'tgbt' as const,
    parent_id: null,
    nivel_tension: 'BT' as const,
    device_id: null,
    es_virtual: false,
    orden: 0,
    voltaje: '380V',
    corriente_nominal: 1000,
    tipo_fase: 'trifásica' as const,
    estado: 'en_servicio' as const,
    sector: 'Producción',
  }

  it('monta sin errores', () => {
    mockFetch.mockResolvedValue(nodoValido)
    const wrapper = mount(PanelCriteriosNomenclatura, {
      props: { nodoId: 'node-test' },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('renderiza título del panel', async () => {
    mockFetch.mockResolvedValue(nodoValido)
    const wrapper = mount(PanelCriteriosNomenclatura, {
      props: { nodoId: 'node-test' },
    })
    await flushPromises()
    expect(wrapper.text()).toContain('Criterios Técnicos')
  })

  it('maneja error de carga', async () => {
    mockFetch.mockResolvedValue(null)
    const wrapper = mount(PanelCriteriosNomenclatura, {
      props: { nodoId: 'node-invalid' },
    })
    await flushPromises()
    const hasError =
      wrapper.text().includes('No se pudieron cargar') || wrapper.text().includes('Error al cargar')
    expect(hasError).toBe(true)
  })

  it('renderiza contenido cuando carga éxito', async () => {
    mockFetch.mockResolvedValue(nodoValido)
    const wrapper = mount(PanelCriteriosNomenclatura, {
      props: { nodoId: 'node-test' },
    })
    await flushPromises()
    expect(wrapper.text()).toContain('Descripción')
  })
})
