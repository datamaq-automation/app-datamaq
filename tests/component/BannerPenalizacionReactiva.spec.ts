import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'

import type { AnaliticaCalidadEnergia } from '@/core/types/telemetria'
import BannerPenalizacionReactiva from '@/features/telemetria/components/BannerPenalizacionReactiva.vue'

import { analiticaValida } from '../fixtures'

describe('features/telemetria/components/BannerPenalizacionReactiva', () => {
  it('renderiza el monto mensual estimado y el banco de capacitores sugerido', () => {
    const wrapper = mount(BannerPenalizacionReactiva, { props: { analitica: analiticaValida } })

    const banner = wrapper.find('[data-test="banner-penalizacion-reactiva"]')
    expect(banner.exists()).toBe(true)
    expect(banner.text()).toContain('Alerta de Penalización por Energía Reactiva')
    expect(banner.text()).toContain('1.098.487,80')
    expect(banner.text()).toContain('50.00 kVAr')
  })

  it('omite el banco sugerido cuando el backend se abstiene de dimensionarlo', () => {
    const sinBanco: AnaliticaCalidadEnergia = { ...analiticaValida, banco_sugerido_kvar: null }
    const wrapper = mount(BannerPenalizacionReactiva, { props: { analitica: sinBanco } })

    expect(wrapper.text()).toContain('Alerta de Penalización por Energía Reactiva')
    expect(wrapper.text()).not.toContain('Banco de capacitores sugerido')
  })

  it('muestra botón "Cotizar banco" si hay recomendación de banco y emite evento cotizar al clickear', async () => {
    const wrapper = mount(BannerPenalizacionReactiva, { props: { analitica: analiticaValida } })

    const boton = wrapper.find('[data-test="boton-cotizar-banco"]')
    expect(boton.exists()).toBe(true)
    expect(boton.text()).toContain('Cotizar banco')

    await boton.trigger('click')
    expect(wrapper.emitted('cotizar')).toHaveLength(1)
  })

  it('oculta el botón "Cotizar banco" cuando banco_comercial_sugerido o banco_sugerido_kvar es null', () => {
    const sinBanco: AnaliticaCalidadEnergia = { ...analiticaValida, banco_sugerido_kvar: null }
    const wrapper = mount(BannerPenalizacionReactiva, { props: { analitica: sinBanco } })

    expect(wrapper.find('[data-test="boton-cotizar-banco"]').exists()).toBe(false)
  })

  it('muestra mensaje de planta bien compensada cuando razon_no_recomendacion indica FP > 0.95 y oculta recomendación', () => {
    const bienCompensada: AnaliticaCalidadEnergia = {
      ...analiticaValida,
      banco_sugerido_kvar: 75.0,
      fp_promedio: 0.996,
      razon_no_recomendacion: 'FP superior a 0.95',
    }
    const wrapper = mount(BannerPenalizacionReactiva, { props: { analitica: bienCompensada } })

    expect(wrapper.text()).toContain(
      'Tu planta está bien compensada (FP=0.996 > 0.95). Sin banco necesario.',
    )
    expect(wrapper.text()).not.toContain('Banco de capacitores sugerido')
    expect(wrapper.text()).not.toContain('75.00 kVAr')
    expect(wrapper.text()).not.toContain('Alerta de Penalización por Energía Reactiva')
    expect(wrapper.find('[data-test="boton-cotizar-banco"]').exists()).toBe(false)
  })

  it('muestra mensaje de planta bien compensada con formato fallback FP=X cuando no se especifica fp_promedio', () => {
    const bienCompensadaSinFp: AnaliticaCalidadEnergia = {
      ...analiticaValida,
      razon_no_recomendacion: 'FP superior a 0.95',
    }
    const wrapper = mount(BannerPenalizacionReactiva, { props: { analitica: bienCompensadaSinFp } })

    expect(wrapper.text()).toContain(
      'Tu planta está bien compensada (FP=X > 0.95). Sin banco necesario.',
    )
    expect(wrapper.find('[data-test="boton-cotizar-banco"]').exists()).toBe(false)
  })

  it('muestra mensaje de evaluación pendiente cuando pendiente_30_dias es true y oculta recomendación', () => {
    const enEvaluacion: AnaliticaCalidadEnergia = {
      ...analiticaValida,
      banco_sugerido_kvar: 50.0,
      pendiente_30_dias: true,
      periodo_dias_analizado: 11,
      dias_faltantes: 19,
    }
    const wrapper = mount(BannerPenalizacionReactiva, { props: { analitica: enEvaluacion } })

    expect(wrapper.text()).toContain('En evaluación (faltan 19 días para 30 días)')
    expect(wrapper.text()).not.toContain('Banco de capacitores sugerido')
    expect(wrapper.find('[data-test="boton-cotizar-banco"]').exists()).toBe(false)
  })

  it('muestra fallback de días faltantes si pendiente_30_dias es true pero no se indican días', () => {
    const enEvaluacionSinDias: AnaliticaCalidadEnergia = {
      ...analiticaValida,
      pendiente_30_dias: true,
    }
    const wrapper = mount(BannerPenalizacionReactiva, { props: { analitica: enEvaluacionSinDias } })

    expect(wrapper.text()).toContain('En evaluación (faltan X días para 30 días)')
    expect(wrapper.find('[data-test="boton-cotizar-banco"]').exists()).toBe(false)
  })

  it('muestra mensaje de sobrecompensación sostenida y oculta recomendación y botón', () => {
    const sobrecompensada: AnaliticaCalidadEnergia = {
      ...analiticaValida,
      sobrecompensacion_sostenida: true,
      razon_no_recomendacion: 'Sobrecompensación reactiva sostenida (régimen capacitivo)',
    }
    const wrapper = mount(BannerPenalizacionReactiva, { props: { analitica: sobrecompensada } })

    expect(wrapper.text()).toContain('Sobrecompensación reactiva sostenida')
    expect(wrapper.text()).not.toContain('Banco de capacitores sugerido')
    expect(wrapper.find('[data-test="boton-cotizar-banco"]').exists()).toBe(false)
  })
  it('usa el texto único de sobrecompensación cuando el backend no envía razón', () => {
    const sinRazon: AnaliticaCalidadEnergia = {
      ...analiticaValida,
      sobrecompensacion_sostenida: true,
      razon_no_recomendacion: null,
    }
    const wrapper = mount(BannerPenalizacionReactiva, { props: { analitica: sinRazon } })
    expect(wrapper.text()).toContain(
      'Banco de capacitores sobredimensionado o con pasos encendidos en vacío.',
    )
    expect(wrapper.text()).not.toContain('No se recomienda instalar banco de capacitores')
  })
})
