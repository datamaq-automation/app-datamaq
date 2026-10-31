import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import DistorsionArmonicaCard from '@/features/telemetria/components/DistorsionArmonicaCard.vue'
import type { LecturaInstantanea } from '@/core/types/telemetria'
import { lecturaInstantanea } from '../fixtures'

type FaseMock = Partial<LecturaInstantanea['fase_r']>

function conFases(r: FaseMock, s: FaseMock, t: FaseMock): LecturaInstantanea {
  return {
    ...lecturaInstantanea,
    fase_r: { ...lecturaInstantanea.fase_r, ...r },
    fase_s: { ...lecturaInstantanea.fase_s, ...s },
    fase_t: { ...lecturaInstantanea.fase_t, ...t },
  }
}

describe('DistorsionArmonicaCard', () => {
  it('muestra el THD_V de cada fase con su estado contra el límite de 5 %', () => {
    const wrapper = mount(DistorsionArmonicaCard, {
      props: {
        instantanea: conFases({ thd_v_pct: 3.2 }, { thd_v_pct: 7.1 }, { thd_v_pct: null }),
      },
    })

    expect(wrapper.find('[data-test="thd-v-valor-r"]').text()).toBe('3.2 %')
    expect(wrapper.find('[data-test="thd-v-estado-r"]').text()).toBe('Dentro del límite')
    expect(wrapper.find('[data-test="thd-v-valor-s"]').text()).toBe('7.1 %')
    expect(wrapper.find('[data-test="thd-v-estado-s"]').text()).toBe('Supera 5 %')
    expect(wrapper.find('[data-test="thd-v-estado-t"]').text()).toBe('Sin dato')
  })

  it('muestra el THD_I como valor principal cuando el backend lo marca fiable', () => {
    const wrapper = mount(DistorsionArmonicaCard, {
      props: {
        instantanea: conFases(
          { thd_i_pct: 12.4, thd_i_fiable: true },
          { thd_i_pct: 8.0, thd_i_fiable: true },
          { thd_i_pct: 9.1, thd_i_fiable: true },
        ),
      },
    })

    expect(wrapper.find('[data-test="thd-i-valor-r"]').text()).toBe('12.4 %')
    expect(wrapper.text()).not.toContain('Sin dato fiable')
  })

  it.each([
    ['false', false],
    ['null', null],
    ['ausente', undefined],
  ])('oculta el THD_I como número principal cuando fiable es %s', (_nombre, fiable) => {
    const wrapper = mount(DistorsionArmonicaCard, {
      props: {
        instantanea: conFases(
          { thd_i_pct: 992.5, thd_i_fiable: fiable },
          { thd_i_pct: 531, thd_i_fiable: fiable },
          { thd_i_pct: 300, thd_i_fiable: fiable },
        ),
      },
    })

    expect(wrapper.find('[data-test="thd-i-valor-r"]').exists()).toBe(false)
    expect(wrapper.find('[data-test="thd-i-sin-dato-r"]').text()).toBe('Sin dato fiable')
    expect(wrapper.find('[data-test="thd-i-motivo-r"]').text()).toBe(
      'corriente baja: THD no representativo',
    )
  })

  it('deja el valor crudo solo dentro del detalle plegado', () => {
    const wrapper = mount(DistorsionArmonicaCard, {
      props: {
        instantanea: conFases({ thd_i_pct: 992.5, thd_i_fiable: false }, {}, {}),
      },
    })

    const detalle = wrapper.find('[data-test="thd-i-detalle-r"]')
    expect(detalle.element.tagName).toBe('DETAILS')
    expect(detalle.text()).toContain('992.5 %')
    expect(wrapper.find('[data-test="thd-i-valor-r"]').exists()).toBe(false)
  })

  it('no falla sin lectura instantánea y muestra estado vacío', () => {
    const wrapper = mount(DistorsionArmonicaCard, {
      props: { instantanea: null },
    })

    expect(wrapper.find('[data-test="thd-v-estado-r"]').text()).toBe('Sin dato')
    expect(wrapper.find('[data-test="thd-i-sin-dato-r"]').text()).toBe('Sin dato')
    expect(wrapper.find('[data-test="thd-i-motivo-r"]').text()).toBe('Sin medición')
    expect(wrapper.text()).not.toContain('corriente baja')
  })

  it('muestra "Sin medición" cuando la fase no trae THD_I, sin decir que la corriente es baja', () => {
    const wrapper = mount(DistorsionArmonicaCard, {
      props: {
        instantanea: conFases({ thd_i_pct: undefined, thd_i_fiable: undefined }, {}, {}),
      },
    })

    expect(wrapper.find('[data-test="thd-i-sin-dato-r"]').text()).toBe('Sin dato')
    expect(wrapper.find('[data-test="thd-i-motivo-r"]').text()).toBe('Sin medición')
    expect(wrapper.find('[data-test="thd-i-detalle-r"]').exists()).toBe(false)
    expect(wrapper.text()).not.toContain('corriente baja')
  })
})
