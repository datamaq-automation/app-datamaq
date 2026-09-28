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
})
