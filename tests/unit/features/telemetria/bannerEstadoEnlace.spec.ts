import { createPinia, setActivePinia } from 'pinia'
import { mount } from '@vue/test-utils'
import { beforeEach, describe, expect, it } from 'vitest'

import BannerEstadoEnlace from '@/features/telemetria/components/BannerEstadoEnlace.vue'
import { useConexionStore } from '@/features/telemetria/stores/conexion'

describe('BannerEstadoEnlace.vue (ISO 9241-210 & 220 / Accesibilidad de Enlace)', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
  })

  it('declara rol status y atributo aria-live="polite" para lectores de pantalla', () => {
    const wrapper = mount(BannerEstadoEnlace, {
      props: { estado: 'conectado' },
    })

    const banner = wrapper.get('[data-test="banner-estado-enlace"]')
    expect(banner.attributes('role')).toBe('status')
    expect(banner.attributes('aria-live')).toBe('polite')
    expect(banner.classes()).toContain('pointer-events-auto')
  })

  it('muestra estado Conectado cuando el websocket está activo', () => {
    const wrapper = mount(BannerEstadoEnlace, {
      props: { estado: 'conectado' },
    })

    expect(wrapper.get('[data-test="estado-enlace-etiqueta"]').text()).toBe('Conectado')
    expect(wrapper.get('[data-test="estado-enlace-mensaje"]').text()).toContain(
      'Telemetría en tiempo real activa',
    )
    expect(wrapper.find('[data-test="boton-reconectar-enlace"]').exists()).toBe(false)
  })

  it('muestra estado Reconectando en proceso de handshake', () => {
    const wrapper = mount(BannerEstadoEnlace, {
      props: { estado: 'conectando' },
    })

    expect(wrapper.get('[data-test="estado-enlace-etiqueta"]').text()).toBe('Reconectando')
    expect(wrapper.get('[data-test="estado-enlace-mensaje"]').text()).toContain(
      'Restableciendo enlace',
    )
    expect(wrapper.find('[data-test="boton-reconectar-enlace"]').exists()).toBe(false)
  })

  it('muestra Fuera de línea y botón accesible de reconexión cuando está desconectado', async () => {
    const wrapper = mount(BannerEstadoEnlace, {
      props: { estado: 'desconectado' },
    })

    expect(wrapper.get('[data-test="estado-enlace-etiqueta"]').text()).toBe('Fuera de línea')
    expect(wrapper.get('[data-test="estado-enlace-mensaje"]').text()).toContain('Enlace caído')

    const boton = wrapper.find('[data-test="boton-reconectar-enlace"]')
    expect(boton.exists()).toBe(true)
    expect(boton.text()).toContain('Reconectar')

    // Touch target industrial (>=48x48 px en dispositivos táctiles)
    expect(boton.classes()).toContain('min-h-[48px]')
    expect(boton.classes()).toContain('min-w-[48px]')

    await boton.trigger('click')
    expect(wrapper.emitted('reconectar')).toHaveLength(1)
  })

  it('permite ocultar el botón de reconexión si mostrarBotonReconectar es false', () => {
    const wrapper = mount(BannerEstadoEnlace, {
      props: {
        estado: 'desconectado',
        mostrarBotonReconectar: false,
      },
    })

    expect(wrapper.find('[data-test="boton-reconectar-enlace"]').exists()).toBe(false)
  })

  it('obtiene el estado reactivamente desde useConexionStore cuando no se pasa prop', async () => {
    const conexionStore = useConexionStore()
    conexionStore.fijarEstadoConexion('conectando')

    const wrapper = mount(BannerEstadoEnlace)
    expect(wrapper.get('[data-test="estado-enlace-etiqueta"]').text()).toBe('Reconectando')

    conexionStore.fijarEstadoConexion('conectado')
    await wrapper.vm.$nextTick()
    expect(wrapper.get('[data-test="estado-enlace-etiqueta"]').text()).toBe('Conectado')
  })
})
