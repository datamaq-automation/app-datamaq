import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { useCargasStore } from '@/features/analisis-cargas/stores/cargas'
import CargasView from '@/features/analisis-cargas/views/CargasView.vue'

describe('features/analisis-cargas/views/CargasView.vue', () => {
  const cargaMock = {
    id: 'carga-1',
    dispositivo_id: 'dev-1',
    nombre: 'Heladera',
    categoria: 'REFRIGERACION' as const,
    naturaleza_electrica: 'MOTOR' as const,
    patron_operacion: 'CICLICO_TERMOSTATICO' as const,
    potencia_nominal_w: 150.0,
    potencia_esperada_w: 120.0,
    firma: null,
    esta_caracterizada: true,
    activa: true,
    creado_en: '2026-09-06T12:00:00Z',
    actualizado_en: '2026-09-06T12:00:00Z',
  }

  const atribucionMock = {
    dispositivo_id: 'dev-1',
    desde: '2026-08-30T00:00:00Z',
    hasta: '2026-09-06T00:00:00Z',
    energia_total_kwh: 100.0,
    energia_atribuida_kwh: 70.0,
    residual_kwh: 30.0,
    residual_porcentaje: 30.0,
    items: [
      {
        carga_id: 'carga-1',
        nombre: 'Heladera',
        energia_kwh: 70.0,
        porcentaje: 70.0,
        intervalos: 150,
        confianza_media: 0.9,
      },
    ],
    calidad_suficiente: true,
    advertencia: null,
  }

  beforeEach(() => {
    const pinia = createPinia()
    setActivePinia(pinia)
  })

  it('renderiza pestañas principales y KPIs de atribución', () => {
    const store = useCargasStore()
    store.deviceId = 'dev-1'
    store.cargas = [cargaMock]
    store.atribucion = atribucionMock
    store.diasAnalisis = 7

    const wrapper = mount(CargasView, {
      props: {
        deviceId: 'dev-1',
      },
    })

    expect(wrapper.text()).toContain('Desagregación de Cargas (NILM)')
    expect(wrapper.text()).toContain('Desglose de Consumo')
    expect(wrapper.text()).toContain('Bandeja de Eventos')
    expect(wrapper.text()).toContain('Catálogo de Aparatos')
    expect(wrapper.text()).toContain('100.0 kWh')
    expect(wrapper.text()).toContain('Residual Honesto')
  })

  it('permite cambiar el rango de días y disparar análisis', async () => {
    const store = useCargasStore()
    store.deviceId = 'dev-1'
    store.cargas = [cargaMock]
    store.atribucion = atribucionMock
    vi.spyOn(store, 'ejecutarAnalisis').mockResolvedValue()

    const wrapper = mount(CargasView, {
      props: {
        deviceId: 'dev-1',
      },
    })

    const btnAnalizar = wrapper.find('[data-test="btn-analizar-periodo"]')
    expect(btnAnalizar.exists()).toBe(true)

    await btnAnalizar.trigger('click')
    expect(store.ejecutarAnalisis).toHaveBeenCalledWith('dev-1', 7)
  })

  it('deshabilita el botón de análisis cuando puedeEscribir es false', () => {
    const wrapper = mount(CargasView, {
      props: {
        deviceId: 'dev-1',
        puedeEscribir: false,
      },
    })

    const btnAnalizar = wrapper.find('[data-test="btn-analizar-periodo"]')
    expect(btnAnalizar.attributes('disabled')).toBeDefined()
  })

  it('muestra banner informativo cuando esInvitado es true', () => {
    const wrapper = mount(CargasView, {
      props: {
        deviceId: 'dev-1',
        esInvitado: true,
      },
    })

    expect(wrapper.find('[data-test="banner-modo-invitado"]').exists()).toBe(true)
    expect(wrapper.text()).toContain('Modo Invitado: Visualización en solo lectura')
  })
})
