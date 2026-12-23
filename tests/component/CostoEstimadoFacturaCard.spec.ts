import { mount } from '@vue/test-utils'
import { describe, expect, it, vi, beforeEach } from 'vitest'

const { obtenerCostoEstimadoMock } = vi.hoisted(() => ({
  obtenerCostoEstimadoMock: vi.fn(),
}))

vi.mock('@/features/facturas/services/costoEstimadoService', () => ({
  costoEstimadoService: {
    obtenerCostoEstimado: obtenerCostoEstimadoMock,
  },
}))

import CostoEstimadoFacturaCard from '@/features/facturas/components/CostoEstimadoFacturaCard.vue'

const PLANTA_ID = 'test-planta-id'

const dtoCompleto = {
  plantaId: PLANTA_ID,
  periodoActual: '2024-10',
  kwhConsumidoPeriodoActual: 5000,
  valorEnergiaArsKwhPromedio: 10.358,
  costoEnergiaArs: 51790,
  periodoFacturaOrigen: '2024-09',
  avisoTarifaDesactualizada: false,
  costoPotenciaArs: 15000,
  motivoPotenciaSinDato: null,
  motivoEnergySinDato: null,
  fechaFacturaUltimaEnergiaArs: '2024-09-15',
}

describe('features/facturas/components/CostoEstimadoFacturaCard.vue', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('T1: muestra energía + potencia con total correcto (es-AR)', async () => {
    obtenerCostoEstimadoMock.mockResolvedValueOnce(dtoCompleto)
    const wrapper = mount(CostoEstimadoFacturaCard, {
      props: { plantaId: PLANTA_ID },
    })
    await wrapper.vm.$nextTick()
    await new Promise((resolve) => setTimeout(resolve, 0))

    expect(wrapper.find('[data-test="costo-energia"]').text()).toContain('51.790')
    expect(wrapper.find('[data-test="costo-potencia"]').text()).toContain('15.000')
    expect(wrapper.find('[data-test="costo-total"]').text()).toContain('66.790')
  })

  it('T2: solo energía (potencia null) muestra motivo "s/d"', async () => {
    obtenerCostoEstimadoMock.mockResolvedValueOnce({
      ...dtoCompleto,
      costoPotenciaArs: null,
      motivoPotenciaSinDato: 'demanda_maxima_no_disponible',
    })
    const wrapper = mount(CostoEstimadoFacturaCard, {
      props: { plantaId: PLANTA_ID },
    })
    await wrapper.vm.$nextTick()
    await new Promise((resolve) => setTimeout(resolve, 0))

    expect(wrapper.text()).toContain('demanda_maxima_no_disponible')
    expect(wrapper.find('[data-test="costo-potencia-sin-dato"]').exists()).toBe(true)
  })

  it('T3: sin factura reciente (motivoEnergySinDato) muestra "s/d"', async () => {
    obtenerCostoEstimadoMock.mockResolvedValueOnce({
      ...dtoCompleto,
      costoEnergiaArs: null,
      motivoEnergySinDato: 'sin_factura_reciente',
    })
    const wrapper = mount(CostoEstimadoFacturaCard, {
      props: { plantaId: PLANTA_ID },
    })
    await wrapper.vm.$nextTick()
    await new Promise((resolve) => setTimeout(resolve, 0))

    expect(wrapper.text()).toContain('Sin datos')
    expect(wrapper.text()).toContain('tarifa actual no disponible')
  })

  it('T4: tarifa > 35 días muestra aviso ⚠️', async () => {
    const hace40Dias = new Date()
    hace40Dias.setDate(hace40Dias.getDate() - 40)
    const isoDate = hace40Dias.toISOString().split('T')[0]

    obtenerCostoEstimadoMock.mockResolvedValueOnce({
      ...dtoCompleto,
      fechaFacturaUltimaEnergiaArs: isoDate,
    })
    const wrapper = mount(CostoEstimadoFacturaCard, {
      props: { plantaId: PLANTA_ID },
    })
    await wrapper.vm.$nextTick()
    await new Promise((resolve) => setTimeout(resolve, 0))

    const avisoElement = wrapper.find('[data-test="aviso-tarifa"]')
    expect(avisoElement.exists()).toBe(true)
    expect(avisoElement.text()).toContain('más de 35 días sin actualizar')
  })

  it('T5: tarifa ≤ 35 días no muestra aviso', async () => {
    const hace20Dias = new Date()
    hace20Dias.setDate(hace20Dias.getDate() - 20)
    const isoDate = hace20Dias.toISOString().split('T')[0]

    obtenerCostoEstimadoMock.mockResolvedValueOnce({
      ...dtoCompleto,
      fechaFacturaUltimaEnergiaArs: isoDate,
    })
    const wrapper = mount(CostoEstimadoFacturaCard, {
      props: { plantaId: PLANTA_ID },
    })
    await wrapper.vm.$nextTick()
    await new Promise((resolve) => setTimeout(resolve, 0))

    expect(wrapper.find('[data-test="aviso-tarifa"]').exists()).toBe(false)
    expect(wrapper.text()).toContain('Tarifa vigente desde')
  })

  it('T5b: muestra la leyenda de estimación provisoria cuando hay costo', async () => {
    obtenerCostoEstimadoMock.mockResolvedValueOnce(dtoCompleto)
    const wrapper = mount(CostoEstimadoFacturaCard, {
      props: { plantaId: PLANTA_ID },
    })
    await wrapper.vm.$nextTick()
    await new Promise((resolve) => setTimeout(resolve, 0))

    expect(wrapper.find('[data-test="leyenda-provisoria"]').text()).toBe(
      'Estimación provisoria: puede sobreestimar en meses sin exceso de potencia.',
    )
  })

  it('T5c: sin datos (motivoEnergySinDato) no muestra la leyenda', async () => {
    obtenerCostoEstimadoMock.mockResolvedValueOnce({
      ...dtoCompleto,
      costoEnergiaArs: null,
      motivoEnergySinDato: 'sin_factura_reciente',
    })
    const wrapper = mount(CostoEstimadoFacturaCard, {
      props: { plantaId: PLANTA_ID },
    })
    await wrapper.vm.$nextTick()
    await new Promise((resolve) => setTimeout(resolve, 0))

    expect(wrapper.find('[data-test="leyenda-provisoria"]').exists()).toBe(false)
    expect(wrapper.text()).toContain('Sin datos')
  })

  it('T6: loading + error', async () => {
    obtenerCostoEstimadoMock.mockRejectedValueOnce(new Error('Conexión fallida'))
    const wrapper = mount(CostoEstimadoFacturaCard, {
      props: { plantaId: PLANTA_ID },
    })

    expect(wrapper.text()).toContain('Cargando')
    await wrapper.vm.$nextTick()
    await new Promise((resolve) => setTimeout(resolve, 0))

    expect(wrapper.text()).toContain('Conexión fallida')
  })

  it('T7: formatea moneda en es-AR (coma decimal)', async () => {
    obtenerCostoEstimadoMock.mockResolvedValueOnce({
      ...dtoCompleto,
      costoEnergiaArs: 1234.56,
      costoPotenciaArs: 789.12,
    })
    const wrapper = mount(CostoEstimadoFacturaCard, {
      props: { plantaId: PLANTA_ID },
    })
    await wrapper.vm.$nextTick()
    await new Promise((resolve) => setTimeout(resolve, 0))

    expect(wrapper.find('[data-test="costo-energia"]').text()).toContain('1.234,56')
    expect(wrapper.find('[data-test="costo-potencia"]').text()).toContain('789,12')
  })

  it('T8: costoEstimadoHabilitado=false oculta el importe y muestra el aviso por defecto', async () => {
    obtenerCostoEstimadoMock.mockResolvedValueOnce({
      ...dtoCompleto,
      costoEstimadoHabilitado: false,
      motivoCostoNoDisponible: null,
    })
    const wrapper = mount(CostoEstimadoFacturaCard, {
      props: { plantaId: PLANTA_ID },
    })
    await wrapper.vm.$nextTick()
    await new Promise((resolve) => setTimeout(resolve, 0))

    expect(wrapper.find('[data-test="costo-energia"]').exists()).toBe(false)
    expect(wrapper.find('[data-test="costo-total"]').exists()).toBe(false)
    expect(wrapper.find('[data-test="costo-no-disponible"]').text()).toContain(
      'Costo estimado no disponible: en revisión de la estructura tarifaria',
    )
  })

  it('T9: costoEstimadoHabilitado=false muestra el motivo que envía el backend', async () => {
    obtenerCostoEstimadoMock.mockResolvedValueOnce({
      ...dtoCompleto,
      costoEstimadoHabilitado: false,
      motivoCostoNoDisponible: 'Acometida pendiente de confirmación',
    })
    const wrapper = mount(CostoEstimadoFacturaCard, {
      props: { plantaId: PLANTA_ID },
    })
    await wrapper.vm.$nextTick()
    await new Promise((resolve) => setTimeout(resolve, 0))

    expect(wrapper.find('[data-test="costo-no-disponible"]').text()).toContain(
      'Acometida pendiente de confirmación',
    )
    expect(wrapper.find('[data-test="costo-energia"]').exists()).toBe(false)
  })

  it('T10: costoEstimadoHabilitado=true o ausente muestra el importe como antes', async () => {
    obtenerCostoEstimadoMock.mockResolvedValueOnce({
      ...dtoCompleto,
      costoEstimadoHabilitado: true,
    })
    const wrapper = mount(CostoEstimadoFacturaCard, {
      props: { plantaId: PLANTA_ID },
    })
    await wrapper.vm.$nextTick()
    await new Promise((resolve) => setTimeout(resolve, 0))

    expect(wrapper.find('[data-test="costo-energia"]').text()).toContain('51.790')
    expect(wrapper.find('[data-test="costo-no-disponible"]').exists()).toBe(false)
  })

  it('T11: reúne en una sola tarjeta el período, la energía y la tarifa promedio', async () => {
    obtenerCostoEstimadoMock.mockResolvedValueOnce(dtoCompleto)
    const wrapper = mount(CostoEstimadoFacturaCard, { props: { plantaId: PLANTA_ID } })
    await new Promise((resolve) => setTimeout(resolve, 10))

    expect(wrapper.get('[data-test="costo-periodo"]').text()).toBe('2024-10')
    expect(wrapper.get('[data-test="energia-kwh"]').text()).toBe('5,00 MWh')
    expect(wrapper.get('[data-test="tarifa"]').text()).toMatch(/^\$ [\d.]+,\d{3}\/kWh$/)
  })

  it('T12: avisa la tarifa desactualizada que informa el backend aunque no haya fecha', async () => {
    obtenerCostoEstimadoMock.mockResolvedValueOnce({
      ...dtoCompleto,
      fechaFacturaUltimaEnergiaArs: null,
      avisoTarifaDesactualizada: true,
      periodoFacturaOrigen: '2024-08',
    })
    const wrapper = mount(CostoEstimadoFacturaCard, { props: { plantaId: PLANTA_ID } })
    await new Promise((resolve) => setTimeout(resolve, 10))
    expect(wrapper.get('[data-test="aviso-tarifa"]').text()).toContain('2024-08')
  })

  it('T13: vuelve a pedir el costo al cambiar de planta', async () => {
    obtenerCostoEstimadoMock.mockResolvedValue(dtoCompleto)
    const wrapper = mount(CostoEstimadoFacturaCard, { props: { plantaId: PLANTA_ID } })
    await wrapper.setProps({ plantaId: 'otra-planta' })
    expect(obtenerCostoEstimadoMock).toHaveBeenLastCalledWith('otra-planta')
  })
})
