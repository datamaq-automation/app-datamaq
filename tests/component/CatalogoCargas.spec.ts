import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'

import type { Carga } from '@/core/types/cargas'
import CatalogoCargas from '@/features/analisis-cargas/components/CatalogoCargas.vue'

describe('features/analisis-cargas/components/CatalogoCargas.vue', () => {
  const cargaMock: Carga = {
    id: 'c-1',
    dispositivo_id: 'dev-1',
    nombre: 'Pava eléctrica',
    categoria: 'COCCION',
    naturaleza_electrica: 'RESISTIVA',
    patron_operacion: 'MANUAL_PULSO',
    potencia_nominal_w: 1850.0,
    potencia_esperada_w: 1850.0,
    firma: null,
    esta_caracterizada: true,
    activa: true,
    creado_en: '2026-09-06T12:00:00Z',
    actualizado_en: '2026-09-06T12:00:00Z',
  }

  it('renderiza lista de cargas del catálogo', () => {
    const wrapper = mount(CatalogoCargas, {
      props: {
        cargas: [cargaMock],
        cargando: false,
      },
    })

    expect(wrapper.text()).toContain('Pava eléctrica')
    expect(wrapper.text()).toContain('1850 W')
    expect(wrapper.text()).toContain('COCCION')
  })

  it('muestra banner de inicializar presets cuando el catálogo está vacío', async () => {
    const wrapper = mount(CatalogoCargas, {
      props: {
        cargas: [],
        cargando: false,
      },
    })

    expect(wrapper.text()).toContain('Sin cargas configuradas')
    const btnInicializar = wrapper.find('[data-test="btn-inicializar-presets"]')
    expect(btnInicializar.exists()).toBe(true)

    await btnInicializar.trigger('click')
    expect(wrapper.emitted('inicializarPresets')).toBeTruthy()
  })

  it('emite evento abrirModalCrear al pulsar botón de nueva carga', async () => {
    const wrapper = mount(CatalogoCargas, {
      props: {
        cargas: [cargaMock],
        cargando: false,
      },
    })

    const btnCrear = wrapper.find('[data-test="btn-nueva-carga"]')
    expect(btnCrear.exists()).toBe(true)

    await btnCrear.trigger('click')
    expect(wrapper.emitted('abrirModalCrear')).toBeTruthy()
  })

  it('deshabilita botones de acción cuando puedeEscribir es false', () => {
    const wrapper = mount(CatalogoCargas, {
      props: {
        cargas: [cargaMock],
        cargando: false,
        puedeEscribir: false,
      },
    })

    const btnCrear = wrapper.find('[data-test="btn-nueva-carga"]')
    const btnPresets = wrapper.find('[data-test="btn-inicializar-presets"]')
    expect(btnCrear.attributes('disabled')).toBeDefined()
    expect(btnPresets.attributes('disabled')).toBeDefined()

    const btnToggle = wrapper.find('tbody button')
    expect(btnToggle.attributes('disabled')).toBeDefined()
  })
})
