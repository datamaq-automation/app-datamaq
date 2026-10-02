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
  importeNetoPotenciaArs: 15419479.84,
  importeImpuestosPotenciaArs: 5612256.94,
  importeTotalPotenciaArs: 21031736.78,
  importeNetoEnergiaArs: null,
  importeImpuestosEnergiaArs: null,
  importeTotalEnergiaArs: null,
  importeTotalConsolidadoArs: 21031736.78,
  documentos: [],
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

const facturaCammesaMem: FacturaPeriodoDTO = {
  id: 'planta-1-2024-10',
  plantaId: 'planta-1',
  periodo: '2024-10',
  proveedorEnergia: 'CAMMESA',
  proveedorPotencia: 'EDELAP',
  numeroFacturaEnergia: 'CAM-00102024',
  numeroFacturaPotencia: '0000-00000010',
  tarifa: 'T5M12',
  diasFacturados: 31,
  energiaActivaPuntaKwh: 68000,
  energiaActivaRestoKwh: 180000,
  energiaActivaValleKwh: 52960,
  energiaFacturadaKwh: 300960,
  potenciaContratadaPuntaKw: 800,
  potenciaContratadaFueraPuntaKw: 850,
  potenciaAdquiridaPuntaKw: 1049,
  potenciaAdquiridaFueraPuntaKw: 1082,
  potenciaExcedidaPuntaKw: 249,
  potenciaExcedidaFueraPuntaKw: 232,
  importePotenciaArs: 13500000,
  importeEnergiaArs: 3117344,
  importeTotalArs: 43032270.32,
  valorEnergiaArsKwhPromedio: 10.36,
  energiaRegistradaPuntaKwh: null,
  energiaRegistradaRestoKwh: null,
  energiaRegistradaValleKwh: null,
  energiaRegistradaTotalKwh: null,
  energiaReactivaPuntaKvarh: null,
  energiaReactivaRestoKvarh: null,
  energiaReactivaValleKvarh: null,
  potenciaAdquiridaMemKw: 1089.0,
  importePotenciaMemArs: 3079473.0,
  importeAdicionalesMemArs: 14419642.0,
  importeTransporteMemArs: 1785216.0,
  importeOtrosCargosMemArs: 417330.26,
  importeNetoArs: 22551140.0,
  importeImpuestosArs: 6981130.32,
  valorEnergiaIntegralArsKwh: 74.93,
  importeNetoPotenciaArs: 15419479.84,
  importeImpuestosPotenciaArs: 5612256.94,
  importeTotalPotenciaArs: 21031736.78,
  importeNetoEnergiaArs: 22551140.0,
  importeImpuestosEnergiaArs: 6981130.32,
  importeTotalEnergiaArs: 29532270.32,
  importeTotalConsolidadoArs: 50564007.10,
  documentos: [],
}

describe('DetalleFacturaPeriodo — desglose mayorista CAMMESA (MEM)', () => {
  it('renderiza el desglose completo del MEM cuando cuenta con cargos mayoristas (T5)', () => {
    const wrapper = mount(DetalleFacturaPeriodo, {
      props: { factura: facturaCammesaMem, anterior: null, siguiente: null },
    })
    const texto = wrapper.text()
    expect(texto).toContain('Cargo por potencia distribuidora (EDELAP)')
    expect(texto).toContain('Cargo por energía spot MEM')
    expect(texto).toContain('Cargo por potencia MEM')
    expect(texto).toContain('Cargos adicionales MEM')
    expect(texto).toContain('Transporte SADI')
    expect(texto).toContain('Otros cargos MEM (MATER/Adm)')
    expect(texto).toContain('Subtotal neto')
    expect(texto).toContain('Impuestos y tasas (IVA, FNEE)')
    expect(texto).toContain('Total período (con impuestos)')
  })

  it('exhibe ambas tarifas: monómica spot y tarifa integral mayorista (T6)', () => {
    const wrapper = mount(DetalleFacturaPeriodo, {
      props: { factura: facturaCammesaMem, anterior: null, siguiente: null },
    })
    const texto = wrapper.text()
    expect(texto).toContain('Valor medio monómico (spot)')
    expect(texto).toContain('10,36')
    expect(texto).toContain('Tarifa integral mayorista')
    expect(texto).toContain('74,93')
  })

  it('mantiene la visualización compacta previa para facturas tradicionales sin cargos MEM (T7)', () => {
    const wrapper = mount(DetalleFacturaPeriodo, {
      props: { factura: soloPotencia, anterior: null, siguiente: null },
    })
    const texto = wrapper.text()
    expect(texto).toContain('Cargo por potencia (neto)')
    expect(texto).toContain('Cargo por energía')
    expect(texto).toContain('Valor medio de la energía')
    expect(texto).toContain('Total factura (con impuestos)')
    expect(texto).not.toContain('Cargo por potencia MEM')
    expect(texto).not.toContain('Cargos adicionales MEM')
    expect(texto).not.toContain('Transporte SADI')
    expect(texto).not.toContain('Tarifa integral mayorista')
  })
})

describe('DetalleFacturaPeriodo — Desacoplamiento de Comprobantes (EDELAP y CAMMESA)', () => {
  it('renderiza cabecera consolidada con el costo total mensual consolidado', () => {
    const wrapper = mount(DetalleFacturaPeriodo, {
      props: { factura: facturaCammesaMem, anterior: null, siguiente: null },
    })
    const cabecera = wrapper.get('[data-test="cabecera-consolidada"]')
    expect(cabecera.text()).toContain('50.564.007,10')
  })

  it('renderiza tarjetas independientes para distribuidora y mayorista MEM', () => {
    const wrapper = mount(DetalleFacturaPeriodo, {
      props: { factura: facturaCammesaMem, anterior: null, siguiente: null },
    })
    expect(wrapper.find('[data-test="tarjeta-distribuidora"]').exists()).toBe(true)
    expect(wrapper.find('[data-test="tarjeta-mayorista-mem"]').exists()).toBe(true)
  })

  it('tarjeta distribuidora exhibe balance contable cerrado de EDELAP (neto + impuestos == total)', () => {
    const wrapper = mount(DetalleFacturaPeriodo, {
      props: { factura: facturaCammesaMem, anterior: null, siguiente: null },
    })
    const tarjeta = wrapper.get('[data-test="tarjeta-distribuidora"]')
    expect(tarjeta.text()).toContain('EDELAP')
    expect(tarjeta.text()).toContain('0000-00000010')
    expect(tarjeta.text()).toContain('15.419.479,84') // Subtotal neto EDELAP
    expect(tarjeta.text()).toContain('5.612.256,94') // Impuestos EDELAP
    expect(tarjeta.text()).toContain('21.031.736,78') // Total EDELAP
  })

  it('tarjeta mayorista exhibe balance contable cerrado de CAMMESA (neto + impuestos == total)', () => {
    const wrapper = mount(DetalleFacturaPeriodo, {
      props: { factura: facturaCammesaMem, anterior: null, siguiente: null },
    })
    const tarjeta = wrapper.get('[data-test="tarjeta-mayorista-mem"]')
    expect(tarjeta.text()).toContain('CAMMESA')
    expect(tarjeta.text()).toContain('CAM-00102024')
    expect(tarjeta.text()).toContain('22.551.140,00') // Subtotal neto MEM
    expect(tarjeta.text()).toContain('6.981.130,32') // Impuestos MEM
    expect(tarjeta.text()).toContain('29.532.270,32') // Total CAMMESA
  })

  it('si solo hay factura de potencia, tarjeta mayorista exhibe estado sin comprobante de energía', () => {
    const wrapper = mount(DetalleFacturaPeriodo, {
      props: { factura: soloPotencia, anterior: null, siguiente: null },
    })
    expect(wrapper.find('[data-test="tarjeta-distribuidora"]').exists()).toBe(true)
    const tarjetaMem = wrapper.get('[data-test="tarjeta-mayorista-mem"]')
    expect(tarjetaMem.text()).toContain('Sin liquidación de energía cargada')
  })
})
