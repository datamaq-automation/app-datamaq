import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { defineComponent, h } from 'vue'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const { cerrarSesionMock, routeState } = vi.hoisted(() => ({
  cerrarSesionMock: vi.fn(),
  routeState: {
    name: 'dashboard' as string | symbol | null | undefined,
    params: {} as Record<string, string>,
    meta: {} as Record<string, unknown>,
  },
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
import { useDispositivosStore } from '@/features/telemetria/stores/dispositivos'
import { TEMA_STORAGE_KEY } from '@/shared/config/constants'

const stubs = {
  RouterView: true,
  RouterLink: defineComponent({
    props: { to: { type: [String, Object], default: undefined } },
    setup(props, { slots }) {
      return () =>
        h('a', { href: typeof props.to === 'string' ? props.to : undefined }, slots.default?.())
    },
  }),
}

describe('App', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    localStorage.clear()
    cerrarSesionMock.mockReset()
    routeState.name = 'dashboard'
    routeState.params = {}
    routeState.meta = {}
  })

  it('no muestra cabecera sin sesión', () => {
    const wrapper = mount(App, { global: { stubs } })
    expect(wrapper.find('header').exists()).toBe(false)
  })

  it('renderiza skip-link y footer siempre en rutas estándar', () => {
    const wrapper = mount(App, { global: { stubs } })
    expect(wrapper.find('a.skip-link').exists()).toBe(true)
    expect(wrapper.find('footer').exists()).toBe(true)
  })

  it('el footer enlaza al código fuente de la versión desplegada (AGPL §13)', () => {
    const wrapper = mount(App, { global: { stubs } })
    const enlace = wrapper.find('footer a[data-testid="enlace-codigo-fuente"]')
    expect(enlace.exists()).toBe(true)
    expect(enlace.text()).toContain('Código fuente (AGPL)')
    expect(enlace.attributes('href')).toMatch(
      /^https:\/\/github\.com\/datamaq-automation\/app-datamaq/,
    )
    expect(enlace.attributes('target')).toBe('_blank')
    expect(enlace.attributes('rel')).toBe('noopener noreferrer')
  })

  it('en rutas inmersivas (layoutInmersivo: true) no renderiza header ni footer', () => {
    routeState.meta = { layoutInmersivo: true }
    useAuthStore().iniciarSesion('operador', { token: 'jwt', expira_en: '2099-01-01T00:00:00Z' })
    const wrapper = mount(App, { global: { stubs } })
    expect(wrapper.find('header').exists()).toBe(false)
    expect(wrapper.find('footer').exists()).toBe(false)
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

  it('el menu de cuenta no incluye enlace a Facturación (#168)', async () => {
    useAuthStore().restaurarSesion({
      usuario: 'superadmin',
      rol: 'superadmin',
      es_cooperativa: false,
    })
    const wrapper = mount(App, { global: { stubs } })
    await wrapper.find('[data-test="boton-menu-cuenta"]').trigger('click')
    expect(wrapper.find('[data-test="menu-cuenta-panel"]').text()).not.toContain('Facturación')
  })

  it('llama cerrarSesion al pulsar Salir dentro del menu de cuenta', async () => {
    useAuthStore().iniciarSesion('operador', { token: 'jwt', expira_en: '2099-01-01T00:00:00Z' })
    const wrapper = mount(App, { global: { stubs } })
    await wrapper.find('[data-test="boton-menu-cuenta"]').trigger('click')
    await wrapper.find('[data-test="boton-salir"]').trigger('click')
    expect(cerrarSesionMock).toHaveBeenCalled()
  })

  it.each([
    ['btn-abrir-sge-docs', 'SgeDocumentationModal'],
    ['btn-abrir-normativas', 'NormativeCriteriaModal'],
  ])('el menú de la cuenta abre la documentación: %s', async (dataTest, componente) => {
    useAuthStore().iniciarSesion('operador', { token: 'jwt', expira_en: '2099-01-01T00:00:00Z' })
    const wrapper = mount(App, {
      global: { stubs: { ...stubs, SgeDocumentationModal: true, NormativeCriteriaModal: true } },
    })
    const modal = () => wrapper.getComponent({ name: componente })
    expect(modal().props('abierto')).toBe(false)

    await wrapper.get('[data-test="boton-menu-cuenta"]').trigger('click')
    await wrapper.get(`[data-test="${dataTest}"]`).trigger('click')
    expect(modal().props('abierto')).toBe(true)
    expect(wrapper.find('[data-test="menu-cuenta-panel"]').exists()).toBe(false)
  })

  it('la documentación también está en el menú móvil', async () => {
    useAuthStore().iniciarSesion('operador', { token: 'jwt', expira_en: '2099-01-01T00:00:00Z' })
    const wrapper = mount(App, {
      global: { stubs: { ...stubs, SgeDocumentationModal: true, NormativeCriteriaModal: true } },
    })
    await wrapper.get('[data-test="boton-menu-movil"]').trigger('click')
    await wrapper.get('[data-test="btn-guias-movil"]').trigger('click')
    expect(wrapper.getComponent({ name: 'SgeDocumentationModal' }).props('abierto')).toBe(true)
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
    expect(panel.text()).toContain('Desglose de Consumo')
    expect(panel.text()).toContain('Máquinas Registradas')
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
      usuario: 'operador_beta',
      rol: 'operador',
      totp_enabled: false,
      organization_id: 10,
      organizacion_nombre: 'Planta Beta S.A.',
    })
    const wrapper = mount(App, { global: { stubs } })
    const badge = wrapper.find('[data-test="badge-organizacion"]')
    expect(badge.exists()).toBe(true)
    expect(badge.text()).toContain('Planta Beta S.A.')
  })

  it('el badge de organización trunca un nombre largo sin desbordar el ancho fijo del sidebar', () => {
    const auth = useAuthStore()
    auth.restaurarSesion({
      usuario: 'coop-admin',
      rol: 'superadmin',
      organizacion_nombre: 'Cooperativa de Trabajo Ejemplo (Planta Beta)',
    })
    const wrapper = mount(App, { global: { stubs } })
    const badge = wrapper.find('[data-test="badge-organizacion"]')
    expect(badge.classes()).toContain('min-w-0')
    const nombreSpan = badge.find('span.truncate')
    expect(nombreSpan.exists()).toBe(true)
    expect(nombreSpan.classes()).toContain('min-w-0')
    expect(badge.text()).toContain('Cooperativa de Trabajo Ejemplo (Planta Beta)')
  })

  it('renderiza el enlace de navegacion a /asistente', async () => {
    useAuthStore().iniciarSesion('operador', { token: 'jwt', expira_en: '2099-01-01T00:00:00Z' })
    const wrapper = mount(App, { global: { stubs } })
    const botonMenu = wrapper.find('[data-test="boton-menu-movil"]')

    await botonMenu.trigger('click')
    const linkAsistente = wrapper.find('[data-test="link-movil-asistente"]')
    expect(linkAsistente.exists()).toBe(true)
  })

  it('renderiza el enlace a WhatsApp oficial en el sidebar desktop y en el menu movil', async () => {
    useAuthStore().iniciarSesion('operador', { token: 'jwt', expira_en: '2099-01-01T00:00:00Z' })
    const wrapper = mount(App, { global: { stubs } })

    const linkDesktop = wrapper.find('[data-test="link-whatsapp-sidebar"]')
    expect(linkDesktop.exists()).toBe(true)
    expect(linkDesktop.attributes('href')).toBe('https://wa.me/541156297160')
    expect(linkDesktop.attributes('target')).toBe('_blank')

    const botonMenu = wrapper.find('[data-test="boton-menu-movil"]')
    await botonMenu.trigger('click')
    const linkMovil = wrapper.find('[data-test="link-whatsapp-movil"]')
    expect(linkMovil.exists()).toBe(true)
    expect(linkMovil.attributes('href')).toBe('https://wa.me/541156297160')
    expect(linkMovil.attributes('target')).toBe('_blank')
  })

  function destinosNav(wrapper: ReturnType<typeof mount>): Record<string, string | undefined> {
    const nav = wrapper.find('nav[aria-label="Navegación principal desktop"]')
    return Object.fromEntries(nav.findAll('a').map((a) => [a.text(), a.attributes('href')]))
  }

  it('en una ruta con planta, Dashboard, Cargas y Unifilar mantienen esa planta (T11, D3)', () => {
    useAuthStore().iniciarSesion('operador', { token: 'jwt', expira_en: '2099-01-01T00:00:00Z' })
    routeState.name = 'dashboard-dispositivo'
    routeState.params = { plantaId: 'pB', dispositivoId: 'd1' }
    const destinos = destinosNav(mount(App, { global: { stubs } }))

    expect(destinos.Dashboard).toBe('/plantas/pB')
    expect(destinos['Desglose de Consumo']).toBe('/plantas/pB/analisis-cargas')
    expect(destinos['Máquinas Registradas']).toBe('/plantas/pB/maquinas')
    expect(destinos.Unifilar).toBe('/plantas/pB/unifilar')
    expect(destinos.Dispositivos).toBe('/dispositivos')
  })

  it('sin planta en la ruta, los enlaces van a las entradas que resuelven la planta activa', () => {
    useAuthStore().iniciarSesion('operador', { token: 'jwt', expira_en: '2099-01-01T00:00:00Z' })
    routeState.name = 'dispositivos'
    const destinos = destinosNav(mount(App, { global: { stubs } }))

    expect(destinos.Dashboard).toBe('/')
    expect(destinos['Desglose de Consumo']).toBe('/cargas')
    expect(destinos['Máquinas Registradas']).toBe('/maquinas')
    expect(destinos.Unifilar).toBe('/unifilar')
  })

  it('marca activo Dashboard en cualquiera de sus rutas con planta', () => {
    useAuthStore().iniciarSesion('operador', { token: 'jwt', expira_en: '2099-01-01T00:00:00Z' })
    routeState.name = 'dashboard-nodo'
    routeState.params = { plantaId: 'pB', nodoId: 'n1' }
    const wrapper = mount(App, { global: { stubs } })
    const nav = wrapper.find('nav[aria-label="Navegación principal desktop"]')
    const activos = nav.findAll('[aria-current="page"]').map((a) => a.text())

    expect(activos).toEqual(['Dashboard'])
  })

  it('muestra el selector de planta a superadmin con más de una planta', () => {
    useAuthStore().restaurarSesion({ usuario: 'superadmin1', rol: 'superadmin' })
    const dispositivos = useDispositivosStore()
    dispositivos.plantas = [
      { id: 'p1', slug: 'pA', nombre: 'Planta A' },
      { id: 'p2', slug: 'pB', nombre: 'Planta B' },
    ] as never

    const wrapper = mount(App, { global: { stubs } })
    expect(wrapper.find('[data-test="selector-planta"]').exists()).toBe(true)
    expect(wrapper.find('[data-test="badge-planta-activa"]').exists()).toBe(false)
  })

  it('no muestra el selector de planta a un operador con más de una planta (sin permiso)', () => {
    useAuthStore().iniciarSesion('operador', { token: 'jwt', expira_en: '2099-01-01T00:00:00Z' })
    const dispositivos = useDispositivosStore()
    dispositivos.plantas = [
      { id: 'p1', slug: 'pA', nombre: 'Planta A' },
      { id: 'p2', slug: 'pB', nombre: 'Planta B' },
    ] as never

    const wrapper = mount(App, { global: { stubs } })
    expect(wrapper.find('[data-test="selector-planta"]').exists()).toBe(false)
    expect(wrapper.find('[data-test="badge-planta-activa"]').exists()).toBe(true)
  })

  it('muestra el selector de planta también en el menú móvil, con un id distinto al del desktop', async () => {
    useAuthStore().restaurarSesion({ usuario: 'superadmin1', rol: 'superadmin' })
    const dispositivos = useDispositivosStore()
    dispositivos.plantas = [
      { id: 'p1', slug: 'pA', nombre: 'Planta A' },
      { id: 'p2', slug: 'pB', nombre: 'Planta B' },
    ] as never

    const wrapper = mount(App, { global: { stubs } })
    await wrapper.find('[data-test="boton-menu-movil"]').trigger('click')

    const selectorMovil = wrapper.find('[data-test="selector-planta-movil"]')
    expect(selectorMovil.exists()).toBe(true)
    expect(wrapper.find('[data-test="badge-planta-activa-movil"]').exists()).toBe(false)

    const idDesktop = wrapper.find('[data-test="selector-planta"] select').attributes('id')
    const idMovil = selectorMovil.find('select').attributes('id')
    expect(idMovil).not.toBe(idDesktop)
  })

  it('no muestra el selector de planta a un operador en el menú móvil (sin permiso)', async () => {
    useAuthStore().iniciarSesion('operador', { token: 'jwt', expira_en: '2099-01-01T00:00:00Z' })
    const dispositivos = useDispositivosStore()
    dispositivos.plantas = [
      { id: 'p1', slug: 'pA', nombre: 'Planta A' },
      { id: 'p2', slug: 'pB', nombre: 'Planta B' },
    ] as never

    const wrapper = mount(App, { global: { stubs } })
    await wrapper.find('[data-test="boton-menu-movil"]').trigger('click')

    expect(wrapper.find('[data-test="selector-planta-movil"]').exists()).toBe(false)
    expect(wrapper.find('[data-test="badge-planta-activa-movil"]').exists()).toBe(true)
  })

  it('no renderiza BannerDev en el layout', () => {
    const wrapper = mount(App, { global: { stubs } })
    expect(wrapper.find('[data-test="banner-dev"]').exists()).toBe(false)
  })
})
