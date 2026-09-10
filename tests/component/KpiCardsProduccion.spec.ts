import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'

import KpiCardsProduccion from '@/features/disponibilidad/components/KpiCardsProduccion.vue'
import type { ResumenTurnoProduccion } from '@/core/types/produccion'

const resumen: ResumenTurnoProduccion = {
  turno: 'Turno Mañana (06:00–14:00)',
  bolsasTotales: 5000,
  manijasTotales: 5100,
  impresionesTotales: 5200,
  consumoEnergiaKwh: 342.7,
  velocidadTeoricaBolsasHora: 1200,
  horasTranscurridas: 6,
  serieHoraria: [],
}

describe('features/disponibilidad/components/KpiCardsProduccion', () => {
  it('renderiza los totales de bolsas, manijas, impresiones y energía', () => {
    const wrapper = mount(KpiCardsProduccion, {
      props: { resumen, calidadPorcentaje: 96.15, eficienciaPorcentaje: 69.44 },
    })

    expect(wrapper.find('[data-test="kpi-bolsas-totales"]').text()).toContain('5.000')
    expect(wrapper.find('[data-test="kpi-manijas-totales"]').text()).toContain('5.100')
    expect(wrapper.find('[data-test="kpi-impresiones-totales"]').text()).toContain('5.200')
    expect(wrapper.find('[data-test="kpi-consumo-energia"]').text()).toContain('kWh')
  })

  it('muestra los porcentajes de calidad y eficiencia con un decimal', () => {
    const wrapper = mount(KpiCardsProduccion, {
      props: { resumen, calidadPorcentaje: 96.15, eficienciaPorcentaje: 69.44 },
    })

    expect(wrapper.find('[data-test="kpi-calidad-porcentaje"]').text()).toBe('96.2%')
    expect(wrapper.find('[data-test="kpi-eficiencia-porcentaje"]').text()).toBe('69.4%')
  })

  it('aplica clase de color según el umbral del indicador', () => {
    const alto = mount(KpiCardsProduccion, {
      props: { resumen, calidadPorcentaje: 95, eficienciaPorcentaje: 95 },
    })
    expect(alto.find('[data-test="kpi-calidad-porcentaje"]').classes()).toContain('text-dm-success')

    const medio = mount(KpiCardsProduccion, {
      props: { resumen, calidadPorcentaje: 80, eficienciaPorcentaje: 80 },
    })
    expect(medio.find('[data-test="kpi-calidad-porcentaje"]').classes()).toContain(
      'text-dm-warning',
    )

    const bajo = mount(KpiCardsProduccion, {
      props: { resumen, calidadPorcentaje: 40, eficienciaPorcentaje: 40 },
    })
    expect(bajo.find('[data-test="kpi-calidad-porcentaje"]').classes()).toContain('text-dm-danger')
  })
})
