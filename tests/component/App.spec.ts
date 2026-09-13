import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { defineComponent, h } from 'vue'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const { cerrarSesionMock, routeState } = vi.hoisted(() => ({
  cerrarSesionMock: vi.fn(),
  routeState: { name: 'dashboard' as string | symbol | null | undefined },
}))

vi.mock('@/features/auth/composables/useLogin', () => ({
  useLogin: () => ({
    cargando: false,
    error: null,
    iniciarSesion: vi.fn(),
    cerrarSesion: cerrarSesionMock,
  }),
}))

vi.mock('vue-router', () => ({
  useRoute: () => routeState,
  useRouter: () => ({ push: vi.fn() }),
}))

import App from '@/App.vue'
import { useAuthStore } from '@/features/auth/stores/authStore'
import { TEMA_STORAGE_KEY } from '@/shared/config/constants'

const stubs = {
  RouterView: true,
  RouterLink: defineComponent({
    props: { to: { type: [String, Object], default: undefined } },
    setup(_props, { slots }) {
      return () => h('a', null, slots.default?.())
    },
  }),
}

describe('App', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    localStorage.clear()
    cerrarSesionMock.mockReset()
    routeState.name = 'dashboard'
  })

  it('no muestra cabecera sin sesión', () => {
    const wrapper = mount(App, { global: { stubs } })
    expect(wrapper.find('header').exists()).toBe(false)
  })

  it('renderiza skip-link y footer siempre', () => {
    const wrapper = mount(App, { global: { stubs } })
    expect(wrapper.find('a.skip-link').exists()).toBe(true)
    expect(wrapper.find('footer').exists()).toBe(true)
  })

  it('muestra cabecera con sesión activa', () => {
    useAuthStore().iniciarSesion('operador', { token: 'jwt', expira_en: '2099-01-01T00:00:00Z' })
    const wrapper = mount(App, { global: { stubs } })
    expect(wrapper.find('header').exists()).toBe(true)
  })

  it('muestra cabecera en /perfil con sesión activa', () => {
    routeState.name = 'perfil'
    useAuthStore().iniciarSesion('operador', { token: 'jwt', expira_en: '2099-01-01T00:00:00Z' })
    const wrapper = mount(App, { global: { stubs } })
    expect(wrapper.find('header').exists()).toBe(true)
  })

  it('muestra cabecera y menu desplegable en /unifilar y /layout con sesión activa', () => {
    routeState.name = 'unifilar'
    useAuthStore().iniciarSesion('operador', { token: 'jwt', expira_en: '2099-01-01T00:00:00Z' })
    const wrapper = mount(App, { global: { stubs } })
    expect(wrapper.find('header').exists()).toBe(true)
    expect(wrapper.find('[data-test="boton-menu-movil"]').exists()).toBe(true)

    routeState.name = 'layout'
    const wrapperLayout = mount(App, { global: { stubs } })
    expect(wrapperLayout.find('header').exists()).toBe(true)
    expect(wrapperLayout.find('[data-test="boton-menu-movil"]').exists()).toBe(true)
  })

  it('muestra enlace Mi cuenta al abrir el menu de cuenta', async () => {
    useAuthStore().iniciarSesion('operador', { token: 'jwt', expira_en: '2099-01-01T00:00:00Z' })
    const wrapper = mount(App, { global: { stubs } })
    expect(wrapper.find('[data-test="menu-cuenta-panel"]').exists()).toBe(false)
    await wrapper.find('[data-test="boton-menu-cuenta"]').trigger('click')
    expect(wrapper.find('[data-test="menu-cuenta-panel"]').text()).toContain('Mi cuenta')
  })

  it('llama cerrarSesion al pulsar Salir dentro del menu de cuenta', async () => {
    useAuthStore().iniciarSesion('operador', { token: 'jwt', expira_en: '2099-01-01T00:00:00Z' })
    const wrapper = mount(App, { global: { stubs } })
    await wrapper.find('[data-test="boton-menu-cuenta"]').trigger('click')
    await wrapper.find('[data-test="boton-salir"]').trigger('click')
    expect(cerrarSesionMock).toHaveBeenCalled()
  })

  it('alterna tema entre dark y light al pulsar el boton de tema', async () => {
    useAuthStore().iniciarSesion('operador', { token: 'jwt', expira_en: '2099-01-01T00:00:00Z' })
    const wrapper = mount(App, { global: { stubs } })
    await wrapper.find('[data-test="boton-menu-cuenta"]').trigger('click')
    const botonTema = wrapper.find('[data-test="boton-tema"]')
    expect(botonTema.exists()).toBe(true)

    await botonTema.trigger('click')
    expect(localStorage.getItem(TEMA_STORAGE_KEY)).toBe('claro')

    await botonTema.trigger('click')
    expect(localStorage.getItem(TEMA_STORAGE_KEY)).toBe('oscuro')
  })

  it('renderiza el badge de versión', () => {
    const wrapper = mount(App, { global: { stubs } })
    expect(wrapper.find('.version-badge').exists()).toBe(true)
  })

  it('el logo del header enlaza al sitio institucional con sesión activa', () => {
    useAuthStore().iniciarSesion('operador', { token: 'jwt', expira_en: '2099-01-01T00:00:00Z' })
    const wrapper = mount(App, { global: { stubs } })
    const logo = wrapper.find('a[aria-label="DataMaq, sitio institucional"]')
    expect(logo.exists()).toBe(true)
    expect(logo.attributes('href')).toBe('https://datamaq.com.ar')
    expect(logo.attributes('target')).toBeUndefined()
  })

  it('renderiza el boton de menu movil con atributos ARIA y cerrado por defecto', () => {
    useAuthStore().iniciarSesion('operador', { token: 'jwt', expira_en: '2099-01-01T00:00:00Z' })
    const wrapper = mount(App, { global: { stubs } })
    const botonMenu = wrapper.find('[data-test="boton-menu-movil"]')
    expect(botonMenu.exists()).toBe(true)
    expect(botonMenu.attributes('aria-expanded')).toBe('false')
    expect(botonMenu.attributes('aria-controls')).toBe('menu-movil')
    expect(wrapper.find('[data-test="panel-menu-movil"]').exists()).toBe(false)
  })

  it('abre y cierra el panel de menu movil al pulsar el boton hamburguesa', async () => {
    useAuthStore().iniciarSesion('operador', { token: 'jwt', expira_en: '2099-01-01T00:00:00Z' })
    const wrapper = mount(App, { global: { stubs } })
    const botonMenu = wrapper.find('[data-test="boton-menu-movil"]')

    // Abrir menú
    await botonMenu.trigger('click')
    expect(botonMenu.attributes('aria-expanded')).toBe('true')
    const panel = wrapper.find('[data-test="panel-menu-movil"]')
    expect(panel.exists()).toBe(true)
    expect(panel.text()).toContain('Dashboard')
    expect(panel.text()).toContain('Dispositivos')
    expect(panel.text()).toContain('Cargas')
    expect(panel.text()).toContain('Unifilar')
    expect(panel.text()).toContain('Mi cuenta')

    // Cerrar menú con el botón
    await botonMenu.trigger('click')
    expect(botonMenu.attributes('aria-expanded')).toBe('false')
    expect(wrapper.find('[data-test="panel-menu-movil"]').exists()).toBe(false)
  })

  it('cierra el menu movil al presionar la tecla Escape', async () => {
    useAuthStore().iniciarSesion('operador', { token: 'jwt', expira_en: '2099-01-01T00:00:00Z' })
    const wrapper = mount(App, { global: { stubs }, attachTo: document.body })
    const botonMenu = wrapper.find('[data-test="boton-menu-movil"]')

    await botonMenu.trigger('click')
    expect(wrapper.find('[data-test="panel-menu-movil"]').exists()).toBe(true)

    // Emitir evento keydown Escape en window
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
    await wrapper.vm.$nextTick()

    expect(wrapper.find('[data-test="panel-menu-movil"]').exists()).toBe(false)
    wrapper.unmount()
  })

  it('cierra el menu movil al hacer clic en un enlace de navegacion', async () => {
    useAuthStore().iniciarSesion('operador', { token: 'jwt', expira_en: '2099-01-01T00:00:00Z' })
    const wrapper = mount(App, { global: { stubs } })
    const botonMenu = wrapper.find('[data-test="boton-menu-movil"]')

    await botonMenu.trigger('click')
    expect(wrapper.find('[data-test="panel-menu-movil"]').exists()).toBe(true)

    const linkDispositivos = wrapper.find('[data-test="link-movil-dispositivos"]')
    expect(linkDispositivos.exists()).toBe(true)
    await linkDispositivos.trigger('click')

    expect(wrapper.find('[data-test="panel-menu-movil"]').exists()).toBe(false)
  })

  it('cierra el menu movil al hacer clic en el backdrop de fondo', async () => {
    useAuthStore().iniciarSesion('operador', { token: 'jwt', expira_en: '2099-01-01T00:00:00Z' })
    const wrapper = mount(App, { global: { stubs } })
    const botonMenu = wrapper.find('[data-test="boton-menu-movil"]')

    await botonMenu.trigger('click')
    const backdrop = wrapper.find('[data-test="backdrop-menu-movil"]')
    expect(backdrop.exists()).toBe(true)

    await backdrop.trigger('click')
    expect(wrapper.find('[data-test="panel-menu-movil"]').exists()).toBe(false)
  })

  it('muestra el badge de organizacion cuando el usuario tiene contexto de organizacion', () => {
    const auth = useAuthStore()
    auth.restaurarSesion({
      usuario: 'operador_durax',
      rol: 'operador',
      totp_enabled: false,
      organization_id: 10,
      organizacion_nombre: 'Vajillas Durax S.A.',
    })
    const wrapper = mount(App, { global: { stubs } })
    const badge = wrapper.find('[data-test="badge-organizacion"]')
    expect(badge.exists()).toBe(true)
    expect(badge.text()).toContain('Vajillas Durax S.A.')
  })

  it('renderiza el enlace de navegacion a /soporte', async () => {
    useAuthStore().iniciarSesion('operador', { token: 'jwt', expira_en: '2099-01-01T00:00:00Z' })
    const wrapper = mount(App, { global: { stubs } })
    const botonMenu = wrapper.find('[data-test="boton-menu-movil"]')

    await botonMenu.trigger('click')
    const linkSoporte = wrapper.find('[data-test="link-movil-soporte"]')
    expect(linkSoporte.exists()).toBe(true)
  })
})
