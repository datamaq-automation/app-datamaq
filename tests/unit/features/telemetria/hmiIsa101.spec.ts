import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'

import AlertaItem from '@/features/telemetria/components/AlertaItem.vue'
import IndicadorRangoCosPhi from '@/features/telemetria/components/IndicadorRangoCosPhi.vue'
import PhaseReadingsTable from '@/features/telemetria/components/PhaseReadingsTable.vue'
import type { Alerta } from '@/core/types/alerta'
import { lecturaInstantanea } from '../../../fixtures'

describe('HMI Industrial de Alto Desempeño y Alarmas (ANSI/ISA-101.01 & ISA-18.2 / Épico #76)', () => {
  describe('1. Codificación de Alarmas ISA-18.2 por Forma y Color (AlertaItem.vue)', () => {
    const crearAlerta = (severidad: string, tipo = 'SOBRETENSION'): Alerta => ({
      id: 101,
      dispositivo_id: 'dev-medidor-01',
      tipo_alerta: tipo,
      severidad,
      mensaje: `Alarma de prueba severidad ${severidad}`,
      esta_resuelta: false,
      disparada_en: '2026-11-15T07:00:00.000Z',
      resuelta_en: null,
      fase: 'R',
    })

    it('Prioridad 1 (Crítica / Disparo): renderiza glifo [▲] (triángulo) y realce rojo', () => {
      const wrapper = mount(AlertaItem, {
        props: { alerta: crearAlerta('critical', 'SUBTENSION_CRITICA') },
      })

      const glifo = wrapper.get('[data-test="glifo-alarma-isa"]')
      expect(glifo.text()).toBe('[▲]')
      expect(glifo.classes()).toContain('text-dm-danger')
      expect(glifo.attributes('title')).toContain('Prioridad 1')
    })

    it('Prioridad 2 (Advertencia / Riesgo ENRE): renderiza glifo [◆] (diamante) y realce ámbar', () => {
      const wrapper = mount(AlertaItem, {
        props: { alerta: crearAlerta('warning', 'FACTOR_POTENCIA_ALERTA') },
      })

      const glifo = wrapper.get('[data-test="glifo-alarma-isa"]')
      expect(glifo.text()).toBe('[◆]')
      expect(glifo.classes()).toContain('text-dm-warning')
      expect(glifo.attributes('title')).toContain('Prioridad 2')
    })

    it('Prioridad 3 (Informativa / Evento): renderiza glifo [■] (cuadrado) y tono neutro/cian', () => {
      const wrapper = mount(AlertaItem, {
        props: { alerta: crearAlerta('info', 'SINCRONIZACION_HORARIA') },
      })

      const glifo = wrapper.get('[data-test="glifo-alarma-isa"]')
      expect(glifo.text()).toBe('[■]')
      expect(glifo.classes()).toContain('text-cyan-400')
      expect(glifo.attributes('title')).toContain('Prioridad 3')
    })
  })

  describe('2. Indicador Analógico de Rango Operativo cos φ (Res. ENRE 628/2024)', () => {
    it('Zona Verde: cos φ >= 0.95 se clasifica como óptimo (sin penalización)', () => {
      const wrapper = mount(IndicadorRangoCosPhi, {
        props: { valor: 0.98 },
      })

      expect(wrapper.attributes('data-zona')).toBe('optimo')
      expect(wrapper.attributes('title')).toContain('Óptimo / Sin penalización')
      expect(wrapper.get('svg').attributes('role')).toBe('meter')
      expect(wrapper.get('svg').attributes('aria-valuenow')).toBe('0.98')
      expect(wrapper.find('[data-test="marcador-cursor"]').exists()).toBe(true)
    })

    it('Zona Amarilla: 0.85 <= cos φ < 0.95 se clasifica como advertencia (apercibimiento preventivo)', () => {
      const wrapper = mount(IndicadorRangoCosPhi, {
        props: { valor: 0.9 },
      })

      expect(wrapper.attributes('data-zona')).toBe('advertencia')
      expect(wrapper.attributes('title')).toContain('Apercibimiento preventivo')
      expect(wrapper.get('svg').attributes('aria-valuenow')).toBe('0.9')
    })

    it('Zona Roja: cos φ < 0.85 se clasifica como crítico (penalización contractual activa)', () => {
      const wrapper = mount(IndicadorRangoCosPhi, {
        props: { valor: 0.78 },
      })

      expect(wrapper.attributes('data-zona')).toBe('critico')
      expect(wrapper.attributes('title')).toContain('Penalización contractual activa')
      expect(wrapper.get('svg').attributes('aria-valuenow')).toBe('0.78')
    })

    it('Maneja valores nulos sin romper el renderizado y clasifica como sin_datos', () => {
      const wrapper = mount(IndicadorRangoCosPhi, {
        props: { valor: null },
      })

      expect(wrapper.attributes('data-zona')).toBe('sin_datos')
      expect(wrapper.attributes('title')).toContain('Sin datos')
      expect(wrapper.find('[data-test="marcador-cursor"]').exists()).toBe(false)
    })
  })

  describe('3. Integración en PhaseReadingsTable.vue', () => {
    it('renderiza indicadores de rango de cos φ en filas activas y en consolidado 3Φ', () => {
      const wrapper = mount(PhaseReadingsTable, {
        props: {
          instantanea: lecturaInstantanea,
          fasesConTi: 'R,S,T',
        },
      })

      // Indicadores en cada fase
      expect(wrapper.find('[data-test="indicador-cosphi-R"]').exists()).toBe(true)
      expect(wrapper.find('[data-test="indicador-cosphi-S"]').exists()).toBe(true)
      expect(wrapper.find('[data-test="indicador-cosphi-T"]').exists()).toBe(true)

      // Indicador en pie consolidado 3Φ
      expect(wrapper.find('[data-test="indicador-cosphi-total"]').exists()).toBe(true)

      // Preserva texto numérico tabular limpio en celda
      expect(wrapper.get('[data-test="factor-potencia-R"]').text()).toBe('0.99')
      expect(wrapper.get('[data-test="factor-potencia-total"]').text()).toBe('0.99')
    })
  })
})
