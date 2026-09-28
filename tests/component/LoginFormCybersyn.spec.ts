import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@/shared/config/marca', () => ({
  MARCA: {
    nombreCorto: 'SYNCO',
    nombreCompleto: 'Proyecto SYNCO - Cybersyn - Sinergia Cibernética',
    sitioUrl: 'https://cybersyn.com.ar',
    emailContacto: 'contacto@datamaq.com.ar',
    emailPrivacidad: 'info@datamaq.com.ar',
    soloCooperativas: true,
  },
}))

vi.mock('@/features/auth/composables/useLogin', () => ({
  useLogin: () => ({
    cargando: false,
    error: null,
    iniciarSesion: vi.fn(),
    verificarCodigo2FA: vi.fn(),
    solicitarRecuperacion: vi.fn(),
    entrarComoInvitado: vi.fn(),
    cerrarSesion: vi.fn(),
  }),
}))

vi.mock('vue-router', () => ({
  useRoute: () => ({ query: {} }),
}))

import LoginForm from '@/features/auth/components/LoginForm.vue'

describe('features/auth/components/LoginForm — Cybersyn soloCooperativas', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
  })

  it('no muestra el botón "Entrar como invitado" cuando soloCooperativas es true', () => {
    const wrapper = mount(LoginForm)
    const botonInvitado = wrapper
      .findAll('button')
      .find((b) => b.text().includes('Entrar como invitado'))
    expect(botonInvitado).toBeUndefined()
  })
})
