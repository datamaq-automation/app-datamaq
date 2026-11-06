import { flushPromises, mount, RouterLinkStub } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

const { cerrarSesionMock, obtenerUsuarioActualMock } = vi.hoisted(() => ({
  cerrarSesionMock: vi.fn(),
  obtenerUsuarioActualMock: vi.fn(),
}))

vi.mock('@/core/services/auth', () => ({
  obtenerUsuarioActual: obtenerUsuarioActualMock,
  setup2FA: vi
    .fn()
    .mockResolvedValue({ qr_svg: '<svg></svg>', otpauth_uri: 'otpauth://', secret: 'ABC' }),
  activar2FA: vi.fn().mockResolvedValue({ ok: true, mensaje: 'Activado' }),
  desactivar2FA: vi.fn().mockResolvedValue({ ok: true, mensaje: 'Desactivado' }),
}))

vi.mock('@/features/auth/composables/useLogin', () => ({
  useLogin: () => ({
    cargando: false,
    error: null,
    iniciarSesion: vi.fn(),
    cerrarSesion: cerrarSesionMock,
  }),
}))

import PerfilView from '@/features/auth/views/PerfilView.vue'
import { useAuthStore } from '@/features/auth/stores/authStore'

describe('PerfilView', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    localStorage.clear()
    cerrarSesionMock.mockReset()
    obtenerUsuarioActualMock.mockReset()
    obtenerUsuarioActualMock.mockResolvedValue({
      usuario: 'agustin',
      rol: 'superadmin',
      totp_enabled: false,
    })
  })

  it('muestra usuario y rol de la sesión', () => {
    useAuthStore().restaurarSesion({ usuario: 'agustin', rol: 'superadmin', totp_enabled: false })
    const wrapper = mount(PerfilView)
    expect(wrapper.text()).toContain('agustin')
    expect(wrapper.text()).toContain('superadmin')
  })

  it('con rol retirado en /me cierra la sesión por useLogin', async () => {
    obtenerUsuarioActualMock.mockResolvedValue({
      usuario: 'cuenta_vieja',
      rol: null,
      rolRetirado: true,
      totp_enabled: false,
    })
    useAuthStore().iniciarSesion('cuenta_vieja', {
      token: 'jwt',
      expira_en: '2099-01-01T00:00:00Z',
    })
    mount(PerfilView)
    await flushPromises()
    expect(cerrarSesionMock).toHaveBeenCalledOnce()
  })

  it('muestra "—" cuando el rol es null', () => {
    obtenerUsuarioActualMock.mockResolvedValue({
      usuario: 'operador',
      rol: null,
      totp_enabled: false,
    })
    useAuthStore().iniciarSesion('operador', { token: 'jwt', expira_en: '2099-01-01T00:00:00Z' })
    const wrapper = mount(PerfilView)
    expect(wrapper.text()).toContain('—')
  })

  it('llama a cerrarSesion al pulsar Salir', async () => {
    useAuthStore().restaurarSesion({ usuario: 'agustin', rol: 'superadmin' })
    const wrapper = mount(PerfilView)
    const botonSalir = wrapper.findAll('button').find((b) => b.text().includes('Salir'))
    expect(botonSalir).toBeTruthy()
    await botonSalir?.trigger('click')
    expect(cerrarSesionMock).toHaveBeenCalled()
  })

  it('renderiza sección de 2FA y permite abrir el modal de configuración', async () => {
    useAuthStore().restaurarSesion({ usuario: 'agustin', rol: 'superadmin' })
    const wrapper = mount(PerfilView)

    expect(wrapper.text()).toContain('Autenticador TOTP')
    expect(wrapper.text()).toContain('Desactivado')

    const btnConfigurar = wrapper.find('[data-test="btn-configurar-2fa"]')
    expect(btnConfigurar.exists()).toBe(true)

    await btnConfigurar.trigger('click')
    expect(wrapper.findComponent({ name: 'ModalSetup2FA' }).props('abierto')).toBe(true)

    // Simular evento activado
    await wrapper.findComponent({ name: 'ModalSetup2FA' }).vm.$emit('activado')
    expect(wrapper.text()).toContain('Habilitado')

    // Ahora el botón debe ser Desactivar 2FA
    const btnDesactivar = wrapper.findAll('button').find((b) => b.text().includes('Desactivar 2FA'))
    expect(btnDesactivar).toBeTruthy()
    await btnDesactivar?.trigger('click')
    expect(wrapper.findComponent({ name: 'ModalDesactivar2FA' }).props('abierto')).toBe(true)

    // Simular evento desactivado
    await wrapper.findComponent({ name: 'ModalDesactivar2FA' }).vm.$emit('desactivado')
    expect(wrapper.text()).toContain('Desactivado')
  })

  it('renderiza sección de Privacidad y Derechos ARCO (Ley 25.326)', () => {
    useAuthStore().restaurarSesion({ usuario: 'agustin', rol: 'superadmin' })
    const wrapper = mount(PerfilView)

    const cardPrivacidad = wrapper.find('[data-test="card-privacidad"]')
    expect(cardPrivacidad.exists()).toBe(true)
    expect(cardPrivacidad.text()).toContain('Privacidad y Protección de Datos')

    const enlaceArco = wrapper.find('[data-test="enlace-contacto-arco"]')
    expect(enlaceArco.exists()).toBe(true)
    expect(enlaceArco.attributes('href')).toBe('mailto:info@datamaq.com.ar')

    const linkLegal = wrapper.find('[data-test="enlace-legal-institucional"]')
    expect(linkLegal.exists()).toBe(true)
    expect(linkLegal.attributes('href')).toBe('https://datamaq.com.ar/legal')
    expect(linkLegal.attributes('target')).toBe('_blank')
    expect(linkLegal.attributes('rel')).toContain('noopener')
  })

  it('renderiza sección de Aplicaciones Conectadas / Integraciones', () => {
    useAuthStore().restaurarSesion({ usuario: 'agustin', rol: 'superadmin' })
    const wrapper = mount(PerfilView)

    const cardIntegraciones = wrapper.find('[data-test="card-integraciones"]')
    expect(cardIntegraciones.exists()).toBe(true)
    expect(cardIntegraciones.text()).toContain('Aplicaciones Conectadas / Integraciones')
  })
})

describe('PerfilView — enlace Cambiar contraseña (VITE_FEATURE_CAMBIO_CONTRASENA)', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    obtenerUsuarioActualMock.mockReset()
    obtenerUsuarioActualMock.mockResolvedValue({ usuario: 'agustin', rol: 'superadmin' })
  })

  afterEach(() => {
    vi.unstubAllEnvs()
  })

  it('no muestra el enlace con el flag apagado', () => {
    vi.stubEnv('VITE_FEATURE_CAMBIO_CONTRASENA', 'false')
    useAuthStore().restaurarSesion({ usuario: 'agustin', rol: 'superadmin' })
    const wrapper = mount(PerfilView, { global: { stubs: { RouterLink: RouterLinkStub } } })

    expect(wrapper.find('[data-test="enlace-cambiar-contrasena"]').exists()).toBe(false)
    expect(wrapper.findComponent(RouterLinkStub).exists()).toBe(false)
  })

  it('no muestra el enlace si el flag no está definido', () => {
    vi.stubEnv('VITE_FEATURE_CAMBIO_CONTRASENA', '')
    useAuthStore().restaurarSesion({ usuario: 'agustin', rol: 'superadmin' })
    const wrapper = mount(PerfilView, { global: { stubs: { RouterLink: RouterLinkStub } } })

    expect(wrapper.findComponent(RouterLinkStub).exists()).toBe(false)
  })

  it('muestra el enlace hacia /perfil/cambiar-contrasena con el flag encendido', () => {
    vi.stubEnv('VITE_FEATURE_CAMBIO_CONTRASENA', 'true')
    useAuthStore().restaurarSesion({ usuario: 'agustin', rol: 'superadmin' })
    const wrapper = mount(PerfilView, { global: { stubs: { RouterLink: RouterLinkStub } } })

    const enlace = wrapper.findComponent(RouterLinkStub)
    expect(enlace.exists()).toBe(true)
    expect(enlace.props('to')).toBe('/perfil/cambiar-contrasena')
    expect(enlace.text()).toContain('Cambiar contraseña')
  })
})
