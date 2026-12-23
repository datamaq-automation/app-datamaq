import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const { query, pushMock, replaceMock } = vi.hoisted(() => ({
  query: {} as Record<string, string>,
  pushMock: vi.fn(),
  replaceMock: vi.fn(),
}))

vi.mock('vue-router', async () => {
  const { reactive: reactivo } = await import('vue')
  const queryReactiva = reactivo(query)
  return {
    useRoute: () => ({ query: queryReactiva }),
    useRouter: () => ({ push: pushMock, replace: replaceMock }),
  }
})
vi.mock('@/core/services/facturasService', () => ({
  listarFacturas: vi.fn(),
  subirFactura: vi.fn(),
  obtenerCostoEstimado: vi.fn(),
}))

import { useRoute } from 'vue-router'

import type { FacturaPeriodoDTO } from '@/core/types/facturas'
import { useFacturasStore } from '@/features/facturas/stores/facturasStore'
import FacturasView from '@/features/facturas/views/FacturasView.vue'

function factura(periodo: string): FacturaPeriodoDTO {
  return {
    id: `planta-1-${periodo}`,
    plantaId: 'planta-1',
    periodo,
    proveedorEnergia: null,
    proveedorPotencia: 'EDELAP',
    numeroFacturaEnergia: null,
    numeroFacturaPotencia: `0000-${periodo}`,
    tarifa: 'T3',
    diasFacturados: 30,
    energiaActivaPuntaKwh: null,
    energiaActivaRestoKwh: null,
    energiaActivaValleKwh: null,
    energiaFacturadaKwh: null,
    potenciaContratadaPuntaKw: 800,
    potenciaContratadaFueraPuntaKw: 850,
    potenciaAdquiridaPuntaKw: 700,
    potenciaAdquiridaFueraPuntaKw: 700,
    potenciaExcedidaPuntaKw: 0,
    potenciaExcedidaFueraPuntaKw: 0,
    importePotenciaArs: 1000,
    importeEnergiaArs: null,
    importeTotalArs: 2000,
    valorEnergiaArsKwhPromedio: null,
    energiaRegistradaPuntaKwh: null,
    energiaRegistradaRestoKwh: null,
    energiaRegistradaValleKwh: null,
    energiaRegistradaTotalKwh: null,
    energiaReactivaPuntaKvarh: null,
    energiaReactivaRestoKvarh: null,
    energiaReactivaValleKvarh: null,
    potenciaAdquiridaMemKw: null,
    importePotenciaMemArs: null,
    importeAdicionalesMemArs: null,
    importeTransporteMemArs: null,
    importeOtrosCargosMemArs: null,
    importeNetoArs: null,
    importeImpuestosArs: null,
    valorEnergiaIntegralArsKwh: null,
    importeNetoPotenciaArs: null,
    importeImpuestosPotenciaArs: null,
    importeTotalPotenciaArs: 2000,
    importeNetoEnergiaArs: null,
    importeImpuestosEnergiaArs: null,
    importeTotalEnergiaArs: null,
    importeTotalConsolidadoArs: 2000,
    documentos: [],
  }
}

function montarConFacturas(q: Record<string, string>) {
  const actual = useRoute().query as Record<string, string>
  for (const clave of Object.keys(actual)) delete actual[clave]
  Object.assign(actual, q)
  const store = useFacturasStore()
  store.plantaId = 'planta-1'
  store.facturas = [factura('2024-08'), factura('2024-09')]
  return mount(FacturasView, { props: { plantaId: 'planta-1' } })
}

describe('features/facturas/views/FacturasView.vue — detalle por URL', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    pushMock.mockReset()
    replaceMock.mockReset()
  })

  it('con ?factura= de un período cargado muestra el panel de detalle (T11)', async () => {
    const wrapper = montarConFacturas({ factura: '2024-09' })
    await flushPromises()
    expect(wrapper.find('[data-test="detalle-factura"]').exists()).toBe(true)
    expect(wrapper.text()).toContain('Factura 2024-09')
    expect(replaceMock).not.toHaveBeenCalled()
  })

  it('con ?factura= inexistente limpia la URL y no muestra panel (T11)', async () => {
    const wrapper = montarConFacturas({ factura: '2019-01', otra: 'x' })
    await flushPromises()
    expect(wrapper.find('[data-test="detalle-factura"]').exists()).toBe(false)
    expect(replaceMock).toHaveBeenCalledWith({ query: { otra: 'x' } })
  })

  it('un solo gráfico de potencia, con selector de franja', async () => {
    const wrapper = montarConFacturas({})
    await flushPromises()
    const grafico = () => wrapper.findAllComponents({ name: 'GraficoPotenciaFactura' })
    expect(grafico()).toHaveLength(1)
    expect(grafico()[0]!.props('franja')).toBe('punta')

    await wrapper.get('[data-test="btn-franja-fueraPunta"]').trigger('click')
    expect(grafico()).toHaveLength(1)
    expect(grafico()[0]!.props('franja')).toBe('fueraPunta')
  })

  it('la carga manual está detrás de un botón y «Subir factura» no se muestra', async () => {
    localStorage.clear()
    const wrapper = montarConFacturas({})
    await flushPromises()
    expect(wrapper.findComponent({ name: 'FormularioCargaFactura' }).exists()).toBe(false)
    expect(wrapper.findComponent({ name: 'FormularioSubidaFactura' }).exists()).toBe(false)

    await wrapper.get('[data-test="btn-plegar-factura-manual"]').trigger('click')
    expect(wrapper.findComponent({ name: 'FormularioCargaFactura' }).exists()).toBe(true)
  })
})
