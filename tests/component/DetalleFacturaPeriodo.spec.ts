import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'

import type { FacturaPeriodoDTO } from '@/core/types/facturas'
import DetalleFacturaPeriodo from '@/features/facturas/components/DetalleFacturaPeriodo.vue'

const soloPotencia: FacturaPeriodoDTO = {
  id: 'planta-1-2024-09',
  plantaId: 'planta-1',
  periodo: '2024-09',
  proveedorEnergia: null,
  proveedorPotencia: 'EDELAP',
  numeroFacturaEnergia: null,
  numeroFacturaPotencia: '0000-00000009',
  tarifa: 'T3',
  diasFacturados: 30,
  energiaActivaPuntaKwh: null,
  energiaActivaRestoKwh: null,
  energiaActivaValleKwh: null,
  energiaFacturadaKwh: null,
  potenciaContratadaPuntaKw: 800,
  potenciaContratadaFueraPuntaKw: 850,
  potenciaAdquiridaPuntaKw: 1145,
  potenciaAdquiridaFueraPuntaKw: 700,
  potenciaExcedidaPuntaKw: 345,
  potenciaExcedidaFueraPuntaKw: 0,
  importePotenciaArs: 5000000,
  importeEnergiaArs: null,
  importeTotalArs: 21031736.78,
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
}

describe('features/facturas/components/DetalleFacturaPeriodo.vue', () => {
  it('muestra Nº, exceso marcado, total con impuestos y energía faltante (T9)', () => {
    const wrapper = mount(DetalleFacturaPeriodo, {
      props: { factura: soloPotencia, anterior: null, siguiente: null },
    })
    const texto = wrapper.text()
    expect(texto).toContain('Factura 2024-09')
    expect(texto).toContain('0000-00000009')
    expect(wrapper.findAll('[data-test="exceso"]')).toHaveLength(1)
    expect(texto).toContain('Total factura (con impuestos)')
    expect(texto).toContain('21.031.736,78')
    expect(texto).toContain('Sin factura de energía cargada')
  })

  it('◀ deshabilitado sin anterior, ▶ emite mover y ✕ emite cerrar (T10)', async () => {
    const wrapper = mount(DetalleFacturaPeriodo, {
      props: { factura: soloPotencia, anterior: null, siguiente: '2024-10' },
    })
    expect(wrapper.get('[data-test="detalle-anterior"]').attributes('disabled')).toBeDefined()
    await wrapper.get('[data-test="detalle-siguiente"]').trigger('click')
    await wrapper.get('[data-test="detalle-cerrar"]').trigger('click')
    expect(wrapper.emitted('mover')).toEqual([['2024-10']])
    expect(wrapper.emitted('cerrar')).toHaveLength(1)
  })
})

describe('DetalleFacturaPeriodo — energía registrada', () => {
  it('bloque propio con activa por franja y total, y reactiva en kVArh (T11)', () => {
    const wrapper = mount(DetalleFacturaPeriodo, {
      props: {
        factura: {
          ...soloPotencia,
          energiaRegistradaPuntaKwh: 68310,
          energiaRegistradaRestoKwh: 187506,
          energiaRegistradaValleKwh: 59994,
          energiaRegistradaTotalKwh: 315810,
          energiaReactivaPuntaKvarh: 29538,
          energiaReactivaRestoKvarh: 83304,
          energiaReactivaValleKvarh: 23202,
        },
        anterior: null,
        siguiente: null,
      },
    })
    const bloque = wrapper.get('[data-test="detalle-energia-registrada"]').text()
    expect(bloque).toContain('Energía registrada (medidor distribuidora)')
    expect(bloque).toContain('68,31 MWh')
    expect(bloque).toContain('187,51 MWh')
    expect(bloque).toContain('59,99 MWh')
    expect(bloque).toContain('315,81 MWh')
    expect(bloque).toContain('29,54 MVArh')
    expect(bloque).toContain('83,30 MVArh')
    expect(bloque).toContain('23,20 MVArh')
    expect(wrapper.text()).toContain('Sin factura de energía cargada')
  })

  it('sin registrada, el bloque no existe (T12)', () => {
    const wrapper = mount(DetalleFacturaPeriodo, {
      props: { factura: soloPotencia, anterior: null, siguiente: null },
    })
    expect(wrapper.find('[data-test="detalle-energia-registrada"]').exists()).toBe(false)
  })
})
