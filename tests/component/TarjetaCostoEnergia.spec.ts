import { mount } from '@vue/test-utils'
import { describe, expect, it, vi, beforeEach } from 'vitest'

const { obtenerCostoEstimadoMock } = vi.hoisted(() => ({
  obtenerCostoEstimadoMock: vi.fn(),
}))

vi.mock('@/core/services/facturasService', () => ({
  obtenerCostoEstimado: obtenerCostoEstimadoMock,
}))

import TarjetaCostoEnergia from '@/features/facturas/components/TarjetaCostoEnergia.vue'

const PLANTA_ID = 'test-planta-id'

const dtoCompleto = {
  plantaId: PLANTA_ID,
  periodoActual: '2024-10',
  kwhConsumidoPeriodoActual: 5000,
  valorEnergiaArsKwhPromedio: 10.358,
  costoEnergiaArs: 51790,
  periodoFacturaOrigen: '2024-09',
  avisoTarifaDesactualizada: false,
  costoPotenciaArs: null,
  motivoPotenciaSinDato: 'demanda_maxima_no_disponible',
}

describe('features/facturas/components/TarjetaCostoEnergia.vue', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('muestra energía, tarifa y costo total con datos completos', async () => {
    obtenerCostoEstimadoMock.mockResolvedValueOnce(dtoCompleto)
    const wrapper = mount(TarjetaCostoEnergia, {
      props: { plantaId: PLANTA_ID },
    })
    await wrapper.vm.$nextTick()
    await new Promise((resolve) => setTimeout(resolve, 0))

    expect(wrapper.find('[data-test="energia-kwh"]').text()).toContain('5,00 MWh')
    expect(wrapper.find('[data-test="tarifa"]').text()).toContain('10,358')
    expect(wrapper.find('[data-test="costo-energia"]').text()).toContain('51.790')
    expect(wrapper.find('[data-test="costo-total"]').text()).toContain('51.790')
  })

  it('formatea moneda en es-AR (coma decimal)', async () => {
    obtenerCostoEstimadoMock.mockResolvedValueOnce({
      ...dtoCompleto,
      costoEnergiaArs: 1234.56,
    })
    const wrapper = mount(TarjetaCostoEnergia, {
      props: { plantaId: PLANTA_ID },
    })
    await wrapper.vm.$nextTick()
    await new Promise((resolve) => setTimeout(resolve, 0))

    expect(wrapper.find('[data-test="costo-energia"]').text()).toContain('1.234,56')
  })

  it('muestra "s/d" para potencia cuando no hay dato', async () => {
    obtenerCostoEstimadoMock.mockResolvedValueOnce(dtoCompleto)
    const wrapper = mount(TarjetaCostoEnergia, {
      props: { plantaId: PLANTA_ID },
    })
    await wrapper.vm.$nextTick()
    await new Promise((resolve) => setTimeout(resolve, 0))

    expect(wrapper.find('[data-test="costo-potencia"]').text()).toBe('s/d')
  })

  it('muestra motivo cuando potencia es s/d', async () => {
    obtenerCostoEstimadoMock.mockResolvedValueOnce(dtoCompleto)
    const wrapper = mount(TarjetaCostoEnergia, {
      props: { plantaId: PLANTA_ID },
    })
    await wrapper.vm.$nextTick()
    await new Promise((resolve) => setTimeout(resolve, 0))

    expect(wrapper.text()).toContain('demanda_maxima_no_disponible')
  })

  it('muestra aviso cuando tarifa está desactualizada (>35 días)', async () => {
    obtenerCostoEstimadoMock.mockResolvedValueOnce({
      ...dtoCompleto,
      avisoTarifaDesactualizada: true,
    })
    const wrapper = mount(TarjetaCostoEnergia, {
      props: { plantaId: PLANTA_ID },
    })
    await wrapper.vm.$nextTick()
    await new Promise((resolve) => setTimeout(resolve, 0))

    expect(wrapper.find('[data-test="aviso-tarifa"]').text()).toContain('>35 días')
  })

  it('muestra error si la llamada falla', async () => {
    const errorMsg = 'Error de conexión'
    obtenerCostoEstimadoMock.mockRejectedValueOnce(new Error(errorMsg))
    const wrapper = mount(TarjetaCostoEnergia, {
      props: { plantaId: PLANTA_ID },
    })
    await wrapper.vm.$nextTick()
    await new Promise((resolve) => setTimeout(resolve, 0))

    expect(wrapper.text()).toContain(errorMsg)
  })

  it('muestra estado vacío cuando no hay datos de costo (costoEnergiaArs=null)', async () => {
    obtenerCostoEstimadoMock.mockResolvedValueOnce({
      ...dtoCompleto,
      costoEnergiaArs: null,
      kwhConsumidoPeriodoActual: null,
      valorEnergiaArsKwhPromedio: null,
    })
    const wrapper = mount(TarjetaCostoEnergia, {
      props: { plantaId: PLANTA_ID },
    })
    await wrapper.vm.$nextTick()
    await new Promise((resolve) => setTimeout(resolve, 0))

    expect(wrapper.text()).toContain('Sin datos de costo estimado')
  })

  it('muestra la leyenda de estimación provisoria cuando hay costo', async () => {
    obtenerCostoEstimadoMock.mockResolvedValueOnce(dtoCompleto)
    const wrapper = mount(TarjetaCostoEnergia, {
      props: { plantaId: PLANTA_ID },
    })
    await wrapper.vm.$nextTick()
    await new Promise((resolve) => setTimeout(resolve, 0))

    expect(wrapper.find('[data-test="leyenda-provisoria"]').text()).toBe(
      'Estimación provisoria: puede sobreestimar en meses sin exceso de potencia.',
    )
  })

  it('no muestra la leyenda en el estado sin datos de costo', async () => {
    obtenerCostoEstimadoMock.mockResolvedValueOnce({
      ...dtoCompleto,
      costoEnergiaArs: null,
      kwhConsumidoPeriodoActual: null,
      valorEnergiaArsKwhPromedio: null,
    })
    const wrapper = mount(TarjetaCostoEnergia, {
      props: { plantaId: PLANTA_ID },
    })
    await wrapper.vm.$nextTick()
    await new Promise((resolve) => setTimeout(resolve, 0))

    expect(wrapper.find('[data-test="leyenda-provisoria"]').exists()).toBe(false)
    expect(wrapper.text()).toContain('Sin datos de costo estimado')
  })

  it('pasa plantaId al servicio', async () => {
    obtenerCostoEstimadoMock.mockResolvedValueOnce(dtoCompleto)
    const wrapper = mount(TarjetaCostoEnergia, {
      props: { plantaId: PLANTA_ID },
    })
    await wrapper.vm.$nextTick()
    await new Promise((resolve) => setTimeout(resolve, 0))

    expect(obtenerCostoEstimadoMock).toHaveBeenCalledWith(PLANTA_ID)
  })

  it('recarga datos cuando plantaId cambia', async () => {
    const dtoPlanta1 = { ...dtoCompleto, plantaId: 'planta-1' }
    const dtoPlanta2 = { ...dtoCompleto, plantaId: 'planta-2' }

    obtenerCostoEstimadoMock.mockResolvedValueOnce(dtoPlanta1)
    const wrapper = mount(TarjetaCostoEnergia, {
      props: { plantaId: 'planta-1' },
    })
    await wrapper.vm.$nextTick()
    await new Promise((resolve) => setTimeout(resolve, 0))

    expect(obtenerCostoEstimadoMock).toHaveBeenCalledWith('planta-1')

    obtenerCostoEstimadoMock.mockResolvedValueOnce(dtoPlanta2)
    await wrapper.setProps({ plantaId: 'planta-2' })
    await wrapper.vm.$nextTick()
    await new Promise((resolve) => setTimeout(resolve, 0))

    expect(obtenerCostoEstimadoMock).toHaveBeenCalledWith('planta-2')
  })

  it('suma costo energía y potencia en el total', async () => {
    obtenerCostoEstimadoMock.mockResolvedValueOnce({
      ...dtoCompleto,
      costoEnergiaArs: 10000,
      costoPotenciaArs: 5000,
    })
    const wrapper = mount(TarjetaCostoEnergia, {
      props: { plantaId: PLANTA_ID },
    })
    await wrapper.vm.$nextTick()
    await new Promise((resolve) => setTimeout(resolve, 0))

    expect(wrapper.find('[data-test="costo-total"]').text()).toContain('15.000')
  })
})
