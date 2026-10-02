import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'

import type { FacturaPeriodoDTO } from '@/core/types/facturas'
import GraficoEnergiaFactura from '@/features/facturas/components/GraficoEnergiaFactura.vue'
import GraficoPotenciaFactura from '@/features/facturas/components/GraficoPotenciaFactura.vue'

const facturaMock: FacturaPeriodoDTO = {
  id: 'fac-1',
  plantaId: 'planta-1',
  periodo: '2026-08',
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
  importeNetoPotenciaArs: 150000,
  importeImpuestosPotenciaArs: 50000,
  importeTotalPotenciaArs: 200000,
  importeNetoEnergiaArs: 300000,
  importeImpuestosEnergiaArs: 100000,
  importeTotalEnergiaArs: 400000,
  importeTotalConsolidadoArs: 600000,
  documentos: [],
}

describe('features/facturas/components/GraficoEnergiaFactura.vue', () => {
  it('muestra MensajeSinDatos sin facturas', () => {
    const wrapper = mount(GraficoEnergiaFactura, { props: { facturas: [] } })
    expect(wrapper.text()).toContain('Sin datos')
    expect(wrapper.findAll('rect')).toHaveLength(0)
  })

  it('dibuja una barra por factura', () => {
    const wrapper = mount(GraficoEnergiaFactura, { props: { facturas: [facturaMock] } })
    expect(wrapper.findAll('rect')).toHaveLength(1)
  })

  it('sin ninguna factura de energía muestra el estado vacío, no barras en 0 (T5)', () => {
    const wrapper = mount(GraficoEnergiaFactura, {
      props: {
        facturas: [
          { ...facturaMock, id: 'a', periodo: '2024-10', energiaFacturadaKwh: null },
          { ...facturaMock, id: 'b', periodo: '2024-11', energiaFacturadaKwh: null },
        ],
      },
    })
    expect(wrapper.text()).toContain('Sin factura de energía cargada')
    expect(wrapper.findAll('rect')).toHaveLength(0)
  })

  it('un período sin energía no dibuja barra: null no es 0 (T6)', () => {
    const wrapper = mount(GraficoEnergiaFactura, {
      props: {
        facturas: [
          { ...facturaMock, id: 'a', periodo: '2024-10' },
          { ...facturaMock, id: 'b', periodo: '2024-11', energiaFacturadaKwh: null },
        ],
      },
    })
    expect(wrapper.findAll('rect')).toHaveLength(1)
  })

  it('un consumo facturado de 0 kWh sí es un dato y se dibuja (T7)', () => {
    const wrapper = mount(GraficoEnergiaFactura, {
      props: { facturas: [{ ...facturaMock, energiaFacturadaKwh: 0 }] },
    })
    expect(wrapper.findAll('rect')).toHaveLength(1)
  })

  it('marca en el eje el mes faltante sin dibujarle barra (T8)', () => {
    const wrapper = mount(GraficoEnergiaFactura, {
      props: {
        facturas: [
          { ...facturaMock, id: 'a', periodo: '2024-01' },
          { ...facturaMock, id: 'b', periodo: '2024-03' },
        ],
      },
    })
    expect(wrapper.text()).toContain('2024-02')
    expect(wrapper.findAll('rect')).toHaveLength(2)
  })

  it('rotula s/f el mes sin factura de energía, con tooltip (T11)', () => {
    const wrapper = mount(GraficoEnergiaFactura, {
      props: {
        facturas: [
          { ...facturaMock, id: 'a', periodo: '2024-01' },
          { ...facturaMock, id: 'b', periodo: '2024-03' },
        ],
      },
    })
    const marcas = wrapper.findAll('[data-testid="marca-sin-factura"]')
    expect(marcas).toHaveLength(1)
    expect(marcas[0]!.text()).toContain('s/f')
    expect(marcas[0]!.find('title').text()).toBe('Sin factura de energía cargada (2024-02)')
  })
})

const facturaSoloEnergia: FacturaPeriodoDTO = {
  ...facturaMock,
  id: 'fac-2',
  periodo: '2026-09',
  proveedorPotencia: null,
  potenciaContratadaPuntaKw: null,
  potenciaContratadaFueraPuntaKw: null,
  potenciaAdquiridaPuntaKw: null,
  potenciaAdquiridaFueraPuntaKw: null,
  potenciaExcedidaPuntaKw: null,
  potenciaExcedidaFueraPuntaKw: null,
  importePotenciaArs: null,
}

describe('features/facturas/components/GraficoPotenciaFactura.vue', () => {
  it('un período sin documento de potencia no rompe (barras en 0, no NaN)', () => {
    const wrapper = mount(GraficoPotenciaFactura, {
      props: { facturas: [facturaMock, facturaSoloEnergia], franja: 'punta' },
    })
    expect(wrapper.html()).not.toContain('NaN')
  })

  it('muestra MensajeSinDatos sin facturas', () => {
    const wrapper = mount(GraficoPotenciaFactura, {
      props: { facturas: [], franja: 'punta' },
    })
    expect(wrapper.text()).toContain('Sin datos')
    expect(wrapper.findAll('rect')).toHaveLength(0)
  })

  it('dibuja tres sub-barras por factura para la franja punta', () => {
    const wrapper = mount(GraficoPotenciaFactura, {
      props: { facturas: [facturaMock], franja: 'punta' },
    })
    expect(wrapper.findAll('rect')).toHaveLength(3)
  })

  it('dibuja tres sub-barras por factura para la franja fuera de punta', () => {
    const wrapper = mount(GraficoPotenciaFactura, {
      props: { facturas: [facturaMock], franja: 'fueraPunta' },
    })
    expect(wrapper.findAll('rect')).toHaveLength(3)
  })

  it('marca en el eje el mes faltante sin dibujarle barras (T9)', () => {
    const wrapper = mount(GraficoPotenciaFactura, {
      props: {
        facturas: [
          { ...facturaMock, id: 'a', periodo: '2024-01' },
          { ...facturaMock, id: 'b', periodo: '2024-03' },
        ],
        franja: 'punta',
      },
    })
    expect(wrapper.text()).toContain('2024-02')
    expect(wrapper.findAll('rect')).toHaveLength(6)
    expect(wrapper.html()).not.toContain('NaN')
  })

  it('un período sin documento de potencia no dibuja barras y se rotula s/f (T12)', () => {
    const wrapper = mount(GraficoPotenciaFactura, {
      props: { facturas: [facturaMock, facturaSoloEnergia], franja: 'punta' },
    })
    expect(wrapper.findAll('rect')).toHaveLength(3)
    const marcas = wrapper.findAll('[data-testid="marca-sin-factura"]')
    expect(marcas).toHaveLength(1)
    expect(marcas[0]!.find('title').text()).toBe('Sin factura de potencia cargada (2026-09)')
  })
})

describe('selección de período en los gráficos', () => {
  const dosMeses = [
    { ...facturaMock, id: 'a', periodo: '2024-01' },
    { ...facturaMock, id: 'b', periodo: '2024-03' },
  ]

  it('click en un slot emite seleccionar; el mes s/f no es seleccionable; los rect no cambian (T6)', async () => {
    const wrapper = mount(GraficoPotenciaFactura, {
      props: { facturas: dosMeses, franja: 'punta' },
    })
    const slots = wrapper.findAll('[data-testid="slot-periodo"]')
    expect(slots).toHaveLength(3)
    await slots[2]!.trigger('click')
    expect(wrapper.emitted('seleccionar')).toEqual([['2024-03']])
    expect(slots[1]!.attributes('disabled')).toBeDefined()
    expect(wrapper.findAll('rect')).toHaveLength(6)
  })

  it('el período seleccionado queda resaltado (T7)', () => {
    const wrapper = mount(GraficoEnergiaFactura, {
      props: { facturas: dosMeses, seleccionado: '2024-03' },
    })
    const marcados = wrapper
      .findAll('[data-testid="slot-periodo"]')
      .map((s) => s.attributes('data-seleccionado'))
    expect(marcados).toEqual(['false', 'false', 'true'])
  })
})

describe('GraficoEnergiaFactura — energía registrada (medidor distribuidora)', () => {
  const soloRegistrada = (periodo: string, total: number | null): FacturaPeriodoDTO => ({
    ...facturaMock,
    id: `fac-${periodo}`,
    periodo,
    proveedorEnergia: null,
    energiaFacturadaKwh: null,
    energiaRegistradaTotalKwh: total,
  })

  it('solo registrada: una barra por mes, rotulada registrada y nunca facturada (T6)', () => {
    const wrapper = mount(GraficoEnergiaFactura, {
      props: { facturas: [soloRegistrada('2024-10', 300000), soloRegistrada('2024-11', 315810)] },
    })
    expect(wrapper.text()).not.toContain('Sin factura de energía cargada')
    expect(wrapper.findAll('rect[data-serie="registrada"]')).toHaveLength(2)
    expect(wrapper.findAll('rect[data-serie="facturada"]')).toHaveLength(0)
    const leyenda = wrapper.findAll('[data-testid="leyenda-energia"]').map((l) => l.text())
    expect(leyenda).toEqual(['Registrada (medidor distribuidora)'])
    expect(wrapper.text()).not.toContain('Facturada')
  })

  it('las dos en el mismo mes: dos barras, facturada a la izquierda (T7)', () => {
    const wrapper = mount(GraficoEnergiaFactura, {
      props: { facturas: [{ ...facturaMock, energiaRegistradaTotalKwh: 13000 }] },
    })
    const facturada = wrapper.get('rect[data-serie="facturada"]')
    const registrada = wrapper.get('rect[data-serie="registrada"]')
    expect(wrapper.findAll('rect')).toHaveLength(2)
    expect(Number(facturada.attributes('x'))).toBeLessThan(Number(registrada.attributes('x')))
    expect(wrapper.findAll('[data-testid="leyenda-energia"]')).toHaveLength(2)
  })

  it('s/f solo en el mes sin facturada ni registrada (T8)', () => {
    const wrapper = mount(GraficoEnergiaFactura, {
      props: { facturas: [soloRegistrada('2024-10', 300000), soloRegistrada('2024-11', null)] },
    })
    const marcas = wrapper.findAll('[data-testid="marca-sin-factura"]')
    expect(marcas).toHaveLength(1)
    expect(marcas[0]!.text()).toContain('2024-11')
  })
})
