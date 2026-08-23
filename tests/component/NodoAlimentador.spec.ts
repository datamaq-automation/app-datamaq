import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import type { TelemetriaLatest } from '@/core/types/telemetria'
import NodoAlimentador from '@/features/telemetria/components/unifilar/NodoAlimentador.vue'
import { lecturaInstantanea, telemetriaLatest } from '../fixtures'

const alimMock = {
  id: 'alim-01',
  tag: 'Q01',
  nombre: 'TS-PROD Producción',
  tipo: 'seccional' as const,
  device_uid: 'aa:bb:cc:dd:ee:ff',
  estado_interruptor: 'cerrado' as const,
  calibre_in_A: 400,
  poder_corte_icu_kA: 36,
  ratio_tc: '400/5A',
  cable: '3x(1x185)+95 mm² Cu XLPE',
  longitud_estimada_m: 45,
  destino: 'Tablero Seccional Producción',
  orden: 1,
}

describe('features/telemetria/components/unifilar/NodoAlimentador', () => {
  it('renderiza modo potencia con telemetría en vivo', async () => {
    const wrapper = mount(NodoAlimentador, {
      props: {
        x: 100,
        y: 100,
        alimentador: alimMock,
        modo: 'potencia',
        telemetria: telemetriaLatest,
      },
    })

    expect(wrapper.text()).toContain('Q01')
    expect(wrapper.text()).toContain('TS-PROD')
    expect(wrapper.text()).toContain('400/5A')
    expect(wrapper.text()).toContain('755.0 W')

    await wrapper.find('g').trigger('click')
    expect(wrapper.emitted('click')).toBeTruthy()
  })

  it('renderiza modo calidad con factor de potencia', () => {
    const wrapper = mount(NodoAlimentador, {
      props: {
        x: 100,
        y: 100,
        alimentador: alimMock,
        modo: 'calidad',
        telemetria: telemetriaLatest,
      },
    })

    expect(wrapper.text()).toContain('FP: 0.99')
    expect(wrapper.text()).toContain('THD-V')
  })

  it('renderiza modo esquemático con sección de cable y poder de corte', () => {
    const wrapper = mount(NodoAlimentador, {
      props: {
        x: 100,
        y: 100,
        alimentador: alimMock,
        modo: 'esquematico',
      },
    })

    expect(wrapper.text()).toContain('Cu XLPE')
    expect(wrapper.text()).toContain('Icu: 36kA')
  })

  it('renderiza estado sin telemetría vinculada en modo calidad y potencia', () => {
    const wrapperPotencia = mount(NodoAlimentador, {
      props: {
        x: 100,
        y: 100,
        alimentador: alimMock,
        modo: 'potencia',
        telemetria: null,
      },
    })
    expect(wrapperPotencia.text()).toContain('Alimentador Disponible')

    const wrapperCalidad = mount(NodoAlimentador, {
      props: {
        x: 100,
        y: 100,
        alimentador: alimMock,
        modo: 'calidad',
        telemetria: null,
      },
    })
    expect(wrapperCalidad.text()).toContain('Sin Analizador Enlazado')
  })

  it('renderiza estado de circuito abierto / seccionado cuando el interruptor está abierto', () => {
    const alimAbierto = {
      ...alimMock,
      estado_interruptor: 'abierto' as const,
    }
    const wrapper = mount(NodoAlimentador, {
      props: {
        x: 100,
        y: 100,
        alimentador: alimAbierto,
        modo: 'potencia',
        telemetria: telemetriaLatest,
      },
    })
    expect(wrapper.text()).toContain('Circuito Abierto')
  })

  it('alerta visualmente cuando la corriente supera el calibre nominal', () => {
    const telemetriaSobrecarga: TelemetriaLatest = {
      device_id: 'aa:bb:cc:dd:ee:ff',
      instantanea: {
        ...lecturaInstantanea,
        fase_r: { ...lecturaInstantanea.fase_r, current_A: 450 },
        fase_s: { ...lecturaInstantanea.fase_s, current_A: 450 },
        fase_t: { ...lecturaInstantanea.fase_t, current_A: 450 },
      },
      energia: null,
    }
    const wrapper = mount(NodoAlimentador, {
      props: {
        x: 100,
        y: 100,
        alimentador: alimMock,
        modo: 'potencia',
        telemetria: telemetriaSobrecarga,
      },
    })
    expect(wrapper.find('[data-test="badge-sobrecarga"]').exists()).toBe(true)
  })
})
