import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'

import PowerChart from '@/features/telemetria/components/PowerChart.vue'
import { EDAD_SIN_DATOS_NUEVOS_MS } from '@/shared/config/constants'
import { lecturaInstantanea } from '../fixtures'

/** Lectura con `registrado_en` desplazado `hace` milisegundos respecto de ahora (mocks del DTO). */
function lecturaHace(hace: number) {
  return { ...lecturaInstantanea, registrado_en: new Date(Date.now() - hace).toISOString() }
}

const SELECTOR_AVISO = '[data-test="aviso-sin-datos-nuevos"]'

describe('features/telemetria/components/PowerChart — estados de error y de datos en vivo (#175)', () => {
  describe('error de carga', () => {
    it('muestra el error en lugar de "Sin datos" cuando la carga falla y no hay lecturas', () => {
      const wrapper = mount(PowerChart, {
        props: { lecturas: [], error: 'Error de red' },
      })

      expect(wrapper.text()).toContain('No se pudieron cargar los datos')
      expect(wrapper.text()).not.toContain('Sin datos')
    })

    it('sigue mostrando "Sin datos" cuando la respuesta llega vacía sin error', () => {
      const wrapper = mount(PowerChart, { props: { lecturas: [], error: null } })

      expect(wrapper.text()).toContain('Sin datos')
      expect(wrapper.text()).not.toContain('No se pudieron cargar los datos')
    })
  })

  describe('modo en vivo sin datos nuevos', () => {
    it('avisa cuando la última lectura supera el umbral del gráfico', () => {
      const wrapper = mount(PowerChart, {
        props: {
          lecturas: [lecturaHace(EDAD_SIN_DATOS_NUEVOS_MS + 16 * 60_000)],
          hasta: null,
        },
      })

      const aviso = wrapper.find(SELECTOR_AVISO)
      expect(aviso.exists()).toBe(true)
      expect(aviso.text()).toContain('Sin datos nuevos')
      expect(aviso.text()).toContain('hace')
    })

    it('no repite el aviso si la pantalla ya lo informa', () => {
      const wrapper = mount(PowerChart, {
        props: {
          lecturas: [lecturaHace(EDAD_SIN_DATOS_NUEVOS_MS + 16 * 60_000)],
          hasta: null,
          avisarSinDatos: false,
        },
      })
      expect(wrapper.find(SELECTOR_AVISO).exists()).toBe(false)
    })

    it('no avisa cuando la última lectura es reciente', () => {
      const wrapper = mount(PowerChart, {
        props: { lecturas: [lecturaHace(60_000)], hasta: null },
      })

      expect(wrapper.find(SELECTOR_AVISO).exists()).toBe(false)
    })

    // Cada punto lleva la hora de inicio de su tramo (5 min en 1 h, 15 min en 24 h, 4 h en 7 días).
    it.each([
      [1, 20, false],
      [1, 21, true],
      [24, 30, false],
      [24, 31, true],
      [168, 255, false],
      [168, 256, true],
    ])(
      'en la ventana de %i h, con el último punto de hace %i min, avisa = %s',
      (horas, min, avisa) => {
        const wrapper = mount(PowerChart, {
          props: { lecturas: [lecturaHace(min * 60_000 - 1_000)], rangoHoras: horas, hasta: null },
        })
        expect(wrapper.find(SELECTOR_AVISO).exists()).toBe(avisa)
      },
    )

    it('no avisa en modo histórico aunque los datos sean viejos (la ventana está anclada en `hasta`)', () => {
      const wrapper = mount(PowerChart, {
        props: {
          lecturas: [lecturaHace(EDAD_SIN_DATOS_NUEVOS_MS + 16 * 60_000)],
          hasta: new Date(),
        },
      })

      expect(wrapper.find(SELECTOR_AVISO).exists()).toBe(false)
    })

    it('no avisa sin lecturas (el estado vacío ya lo indica)', () => {
      const wrapper = mount(PowerChart, { props: { lecturas: [], hasta: null } })

      expect(wrapper.find(SELECTOR_AVISO).exists()).toBe(false)
      expect(wrapper.text()).toContain('Sin datos')
    })
  })
})
