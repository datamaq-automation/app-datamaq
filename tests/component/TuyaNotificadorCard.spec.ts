import { describe, it, expect } from 'vitest'
import { mount, config } from '@vue/test-utils'
import TuyaNotificadorCard from '@/features/telemetria/components/TuyaNotificadorCard.vue'
import type { NotificadorEstado } from '@/core/schemas/notificadorSchema'

// Stub de componentes del UI para tests
config.global.stubs = {
  BaseCard: { template: '<div><slot /></div>' },
  BaseBadge: { template: '<span><slot /></span>' },
  BaseButton: { template: '<button @click="$emit(\'click\')"><slot /></button>' },
}

describe('TuyaNotificadorCard', () => {
  const mockEstado: NotificadorEstado = {
    alarmaActiva: false,
    potenciaAdquiridaW: 5000,
    potenciaContratadaW: 10000,
    porcentajeUso: 50,
    ultimoEvento: new Date('2026-10-03T15:30:00Z'),
  }

  it('renderiza con estado válido', () => {
    const wrapper = mount(TuyaNotificadorCard, {
      props: { estado: mockEstado },
    })
    expect(wrapper.exists()).toBe(true)
    expect(wrapper.text()).toContain('Notificador Tuya')
  })

  it('renderiza con estado cargando', () => {
    const wrapper = mount(TuyaNotificadorCard, {
      props: { estado: null, cargando: true },
    })
    expect(wrapper.text()).toContain('Cargando estado')
  })

  it('muestra potencia actual y uso', () => {
    const wrapper = mount(TuyaNotificadorCard, {
      props: { estado: mockEstado },
    })
    expect(wrapper.text()).toContain('Potencia Actual')
    expect(wrapper.text()).toContain('Uso')
  })

  it('emite evento desconectar-carga al hacer click en botón', async () => {
    const wrapper = mount(TuyaNotificadorCard, {
      props: { estado: mockEstado },
    })
    const button = wrapper.find('button')
    await button.trigger('click')
    expect(wrapper.emitted('desconectar-carga')).toBeTruthy()
  })

  it('habilita botón cuando hay carga (no en DESACTIVADO)', () => {
    const estadoConCarga: NotificadorEstado = {
      ...mockEstado,
      porcentajeUso: 90,
      potenciaAdquiridaW: 9000,
    }
    const wrapper = mount(TuyaNotificadorCard, {
      props: { estado: estadoConCarga },
    })
    // El botón debe estar disponible cuando porcentajeUso > 85
    expect(wrapper.text()).toContain('Desconectar Carga')
  })

  it('muestra estado de carga', () => {
    const wrapper = mount(TuyaNotificadorCard, {
      props: { estado: null, cargando: true },
    })
    expect(wrapper.text()).toContain('Cargando estado')
  })

  it('muestra mensaje de error cuando falla', () => {
    const wrapper = mount(TuyaNotificadorCard, {
      props: { estado: null, error: 'No se pudo conectar' },
    })
    expect(wrapper.text()).toContain('No se pudo conectar')
  })
})
