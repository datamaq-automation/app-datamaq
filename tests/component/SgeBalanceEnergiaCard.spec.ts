import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import SgeBalanceEnergiaCard from '@/features/telemetria/components/SgeBalanceEnergiaCard.vue'

describe('SgeBalanceEnergiaCard.vue', () => {
  it('renderiza balance normal conciliado y badge auditable ISO 50001', () => {
    const wrapper = mount(SgeBalanceEnergiaCard, {
      props: {
        nodoPadreNombre: 'TGBT Usina',
        energiaPadreKwh: 1000.0,
        energiaHijosSumadaKwh: 975.0,
        residualKwh: 25.0,
        residualPorcentual: 0.025,
        estado: 'CONCILIADO_NORMAL',
        esAuditableIso50001: true,
        detalle: 'Balance normal: residual de 25.0 kWh (2.5%) dentro de pérdidas admisibles.',
      },
    })

    expect(wrapper.find('[data-test="card-balance-energia"]').exists()).toBe(true)
    expect(wrapper.text()).toContain('TGBT Usina')
    expect(wrapper.find('[data-test="badge-auditable"]').exists()).toBe(true)
    expect(wrapper.find('[data-test="badge-estado"]').text()).toBe('Balance Conciliado')
    expect(wrapper.find('[data-test="energia-padre"]').text()).toContain('1000.0')
    expect(wrapper.find('[data-test="energia-hijos"]').text()).toContain('975.0')
    expect(wrapper.find('[data-test="residual-kwh"]').text()).toContain('25.0')
  })

  it('renderiza pérdidas justificadas por distorsión armónica THD', () => {
    const wrapper = mount(SgeBalanceEnergiaCard, {
      props: {
        nodoPadreNombre: 'TGBT Horno',
        energiaPadreKwh: 1000.0,
        energiaHijosSumadaKwh: 935.0,
        residualKwh: 65.0,
        residualPorcentual: 0.065,
        estado: 'PERDIDAS_ELEVADAS_POR_ARMONICOS',
        esAuditableIso50001: true,
        detalle: 'Pérdidas elevadas justificadas por distorsión armónica en corriente.',
        thdIPromedioPct: 22.4,
      },
    })

    expect(wrapper.find('[data-test="badge-estado"]').text()).toBe(
      'Pérdidas por Armónicos (IEEE 519)',
    )
    expect(wrapper.find('[data-test="info-thd"]').exists()).toBe(true)
    expect(wrapper.find('[data-test="info-thd"]').text()).toContain('22.4%')
  })
})
