import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import NodoAlimentador from '@/features/unifilar/components/NodoAlimentador.vue'
import type { AlimentadorUnifilar } from '@/features/unifilar/types/unifilar'
import { telemetriaLatest } from '../fixtures'

const alimentadorBase: AlimentadorUnifilar = {
  id: 'alim-1',
  tag: 'F-01',
  nombre: 'Secado Norte',
  tipo: 'interruptor',
  device_uid: 'aa:bb:cc:dd:ee:ff',
  estado_interruptor: 'cerrado',
  calibre_in_A: 100,
  poder_corte_icu_kA: 10,
  ratio_tc: '100/5',
  cable: '3x50mm2',
  longitud_estimada_m: 25,
  destino: 'Tablero Secado',
  orden: 1,
}

describe('features/unifilar/components/NodoAlimentador', () => {
  it('renderiza sin badge de sobrecarga ni resalte activo cuando no está seleccionado', () => {
    const wrapper = mount(NodoAlimentador, {
      props: {
        x: 0,
        y: 0,
        alimentador: alimentadorBase,
        modo: 'esquematico',
        telemetria: telemetriaLatest,
      },
    })
    expect(wrapper.find('[data-test="badge-sobrecarga"]').exists()).toBe(false)
    expect(wrapper.find('rect').classes()).not.toContain('stroke-dm-primary')
  })

  it('resalta el marco cuando el nodo está activo', () => {
    const wrapper = mount(NodoAlimentador, {
      props: {
        x: 0,
        y: 0,
        alimentador: alimentadorBase,
        modo: 'esquematico',
        telemetria: telemetriaLatest,
        activo: true,
      },
    })
    expect(wrapper.find('rect').classes()).toContain('stroke-dm-primary')
  })

  it('muestra el badge de sobrecarga cuando la corriente promedio supera el calibre nominal', () => {
    const wrapper = mount(NodoAlimentador, {
      props: {
        x: 0,
        y: 0,
        alimentador: { ...alimentadorBase, calibre_in_A: 1 },
        modo: 'esquematico',
        telemetria: telemetriaLatest,
      },
    })
    expect(wrapper.find('[data-test="badge-sobrecarga"]').exists()).toBe(true)
  })

  it('fuerza potencias a cero y oculta sobrecarga cuando el interruptor está abierto', () => {
    const wrapper = mount(NodoAlimentador, {
      props: {
        x: 0,
        y: 0,
        alimentador: { ...alimentadorBase, estado_interruptor: 'abierto', calibre_in_A: 1 },
        modo: 'esquematico',
        telemetria: telemetriaLatest,
      },
    })
    expect(wrapper.find('[data-test="badge-sobrecarga"]').exists()).toBe(false)
  })

  it('maneja ausencia de telemetría sin errores (corriente promedio null)', () => {
    const wrapper = mount(NodoAlimentador, {
      props: {
        x: 0,
        y: 0,
        alimentador: alimentadorBase,
        modo: 'esquematico',
        telemetria: null,
      },
    })
    expect(wrapper.find('[data-test="badge-sobrecarga"]').exists()).toBe(false)
  })

  it('emite click al interactuar con el nodo', async () => {
    const wrapper = mount(NodoAlimentador, {
      props: {
        x: 0,
        y: 0,
        alimentador: alimentadorBase,
        modo: 'esquematico',
        telemetria: telemetriaLatest,
      },
    })
    await wrapper.find('g').trigger('click')
    expect(wrapper.emitted('click')).toBeTruthy()
  })
})
