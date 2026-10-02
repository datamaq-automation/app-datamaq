import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'

import type { FacturaPeriodoDTO } from '@/core/types/facturas'
import TablaHistoricoFacturas from '@/features/facturas/components/TablaHistoricoFacturas.vue'

function factura(periodo: string): FacturaPeriodoDTO {
  return {
    id: `fac-${periodo}`,
    plantaId: 'planta-1',
    periodo,
    proveedorEnergia: 'CAMMESA',
    proveedorPotencia: 'EDELAP',
    numeroFacturaEnergia: 'CAM-SINTETICA-1',
    numeroFacturaPotencia: '0000-00000001',
    tarifa: 'T5M12',
    diasFacturados: 31,
    energiaActivaPuntaKwh: 4000,
    energiaActivaRestoKwh: 5000,
    energiaActivaValleKwh: 3500,
    energiaFacturadaKwh: 12500,
    potenciaContratadaPuntaKw: 100,
    potenciaContratadaFueraPuntaKw: 120,
    potenciaAdquiridaPuntaKw: 80,
    potenciaAdquiridaFueraPuntaKw: 95,
    potenciaExcedidaPuntaKw: 0,
    potenciaExcedidaFueraPuntaKw: 5,
    importePotenciaArs: 150000,
    importeEnergiaArs: 450000,
    importeTotalArs: 600000,
    valorEnergiaArsKwhPromedio: 36,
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
    importeNetoPotenciaArs: 110000,
    importeImpuestosPotenciaArs: 40000,
    importeTotalPotenciaArs: 150000,
    importeNetoEnergiaArs: 330000,
    importeImpuestosEnergiaArs: 120000,
    importeTotalEnergiaArs: 450000,
    importeTotalConsolidadoArs: 600000,
    documentos: [],
  }
}

describe('features/facturas/components/TablaHistoricoFacturas.vue', () => {
  it('muestra estado vacío explícito sin facturas', () => {
    const wrapper = mount(TablaHistoricoFacturas, { props: { facturas: [] } })

    expect(wrapper.find('[data-test="factura-sin-datos"]').exists()).toBe(true)
    expect(wrapper.findAll('[data-test="factura-fila"]')).toHaveLength(0)
  })

  it('ordena las filas por período descendente', () => {
    const wrapper = mount(TablaHistoricoFacturas, {
      props: { facturas: [factura('2026-06'), factura('2026-08'), factura('2026-07')] },
    })

    const filas = wrapper.findAll('[data-test="factura-fila"]')
    expect(filas.map((f) => f.find('td').text())).toEqual(['2026-08', '2026-07', '2026-06'])
  })

  it('muestra los valores discriminados Punta / Fuera de Punta', () => {
    const wrapper = mount(TablaHistoricoFacturas, { props: { facturas: [factura('2026-08')] } })

    expect(wrapper.text()).toContain('80.0 kW / 95.0 kW')
  })

  it('muestra los dos proveedores del período cuando energía y potencia vienen de distribuidoras distintas', () => {
    const wrapper = mount(TablaHistoricoFacturas, { props: { facturas: [factura('2026-08')] } })

    expect(wrapper.text()).toContain('CAMMESA / EDELAP')
  })

  it('un período sin documento de potencia muestra "—" en vez de 0 kW (no es lo mismo sin dato que cero)', () => {
    const facturaSoloEnergia: FacturaPeriodoDTO = {
      ...factura('2026-09'),
      proveedorPotencia: null,
      potenciaContratadaPuntaKw: null,
      potenciaContratadaFueraPuntaKw: null,
      potenciaAdquiridaPuntaKw: null,
      potenciaAdquiridaFueraPuntaKw: null,
      potenciaExcedidaPuntaKw: null,
      potenciaExcedidaFueraPuntaKw: null,
      importePotenciaArs: null,
    }
    const wrapper = mount(TablaHistoricoFacturas, { props: { facturas: [facturaSoloEnergia] } })

    expect(wrapper.text()).toContain('CAMMESA')
    expect(wrapper.text()).toContain('— / —')
    expect(wrapper.text()).not.toContain('0.0 kW')
  })
})

describe('TablaHistoricoFacturas — selección de período', () => {
  it('el período es un botón que emite seleccionar una sola vez y marca la fila (T8)', async () => {
    const wrapper = mount(TablaHistoricoFacturas, {
      props: { facturas: [factura('2024-08'), factura('2024-09')], seleccionado: '2024-09' },
    })
    const botones = wrapper.findAll('[data-test="factura-periodo"]')
    // Más reciente primero: 2024-09, 2024-08.
    expect(botones.map((b) => b.attributes('aria-pressed'))).toEqual(['true', 'false'])
    await botones[1]!.trigger('click')
    expect(wrapper.emitted('seleccionar')).toEqual([['2024-08']])
  })
})

describe('TablaHistoricoFacturas — energía registrada', () => {
  it('columna propia, separada de la facturada (T10)', () => {
    const wrapper = mount(TablaHistoricoFacturas, {
      props: {
        facturas: [
          {
            ...factura('2024-11'),
            proveedorEnergia: null,
            energiaFacturadaKwh: null,
            energiaRegistradaTotalKwh: 315810,
          },
        ],
      },
    })
    const encabezados = wrapper.findAll('th').map((th) => th.text())
    expect(encabezados).toContain('Energía facturada')
    expect(encabezados).toContain('Energía registrada (medidor distrib.)')
    const celdas = wrapper.get('[data-test="factura-fila"]').findAll('td')
    const iFacturada = encabezados.indexOf('Energía facturada')
    const iRegistrada = encabezados.indexOf('Energía registrada (medidor distrib.)')
    expect(celdas[iFacturada]!.text()).toBe('—')
    expect(celdas[iRegistrada]!.text()).toBe('315,81 MWh')
  })
})

describe('TablaHistoricoFacturas — columnas segregadas de importes por proveedor', () => {
  it('contiene columnas Peaje Red (EDELAP), Energía MEM (CAMMESA) y Total Período', () => {
    const wrapper = mount(TablaHistoricoFacturas, {
      props: { facturas: [factura('2026-08')] },
    })
    const encabezados = wrapper.findAll('th').map((th) => th.text())
    expect(encabezados).toContain('Peaje Red (EDELAP)')
    expect(encabezados).toContain('Energía MEM (CAMMESA)')
    expect(encabezados).toContain('Total Período')
  })

  it('exhibe importes desglosados para ambos proveedores y el total consolidado', () => {
    const wrapper = mount(TablaHistoricoFacturas, {
      props: { facturas: [factura('2026-08')] },
    })
    const encabezados = wrapper.findAll('th').map((th) => th.text())
    const iPeaje = encabezados.indexOf('Peaje Red (EDELAP)')
    const iEnergia = encabezados.indexOf('Energía MEM (CAMMESA)')
    const iTotal = encabezados.indexOf('Total Período')

    const celdas = wrapper.get('[data-test="factura-fila"]').findAll('td')
    expect(celdas[iPeaje]!.text()).toContain('150.000,00')
    expect(celdas[iEnergia]!.text()).toContain('450.000,00')
    expect(celdas[iTotal]!.text()).toContain('600.000,00')
  })

  it('un período sin potencia muestra "—" en Peaje Red (EDELAP)', () => {
    const soloEnergia = {
      ...factura('2026-08'),
      proveedorPotencia: null,
      importeTotalPotenciaArs: null,
      importePotenciaArs: null,
    }
    const wrapper = mount(TablaHistoricoFacturas, {
      props: { facturas: [soloEnergia] },
    })
    const encabezados = wrapper.findAll('th').map((th) => th.text())
    const iPeaje = encabezados.indexOf('Peaje Red (EDELAP)')
    const celdas = wrapper.get('[data-test="factura-fila"]').findAll('td')
    expect(celdas[iPeaje]!.text()).toBe('—')
  })
})
