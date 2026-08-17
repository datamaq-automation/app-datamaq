import { beforeEach, describe, expect, it } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

import { sesionExpirada } from '@/core/types/auth'
import { useAuthStore } from '@/features/auth/stores/authStore'
import { USUARIO_STORAGE_KEY } from '@/shared/config/constants'

function respuesta(token = 'jwt-token', expiraEn = '2099-01-01T00:00:00Z') {
  return { token, expira_en: expiraEn }
}

describe('core/types/auth — sesionExpirada', () => {
  it('indica sesión vigente y expirada según marca de tiempo', () => {
    const sesion = { usuario: 'op', expiraEnMs: 200 }
    expect(sesionExpirada(sesion, 100)).toBe(false)
    expect(sesionExpirada(sesion, 200)).toBe(true)
    expect(sesionExpirada(sesion, 300)).toBe(true)
  })

  it('no expira cuando expiraEnMs es null (sesión restaurada)', () => {
    const sesion = { usuario: 'op', expiraEnMs: null }
    expect(sesionExpirada(sesion, 100)).toBe(false)
  })
})

describe('features/auth/stores/authStore', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    sessionStorage.clear()
  })

  it('inicia sesión y guarda usuario/expiraEnMs en memoria (sin token)', () => {
    const store = useAuthStore()
    store.iniciarSesion('operador@planta.local', respuesta())
    expect(store.estaAutenticado).toBe(true)
    expect(store.usuario).toBe('operador@planta.local')
    expect(sessionStorage.getItem(USUARIO_STORAGE_KEY)).toBe('operador@planta.local')
  })

  it('estaAutenticado es true con sesión vigente', () => {
    const store = useAuthStore()
    store.iniciarSesion('operador', respuesta('t', '2099-01-01T00:00:00Z'))
    expect(store.estaAutenticado).toBe(true)
  })

  it('estaAutenticado es false con sesión expirada', () => {
    const store = useAuthStore()
    store.iniciarSesion('operador', respuesta('t', '2000-01-01T00:00:00Z'))
    expect(store.estaAutenticado).toBe(false)
  })

  it('cierra sesión y limpia memoria + sessionStorage', () => {
    const store = useAuthStore()
    store.iniciarSesion('operador', respuesta())
    store.cerrarSesion()
    expect(store.estaAutenticado).toBe(false)
    expect(store.usuario).toBeNull()
    expect(sessionStorage.getItem(USUARIO_STORAGE_KEY)).toBeNull()
  })

  it('restaura sesión sin marca de expiración local', () => {
    const store = useAuthStore()
    store.restaurarSesion('operador@planta.local')
    expect(store.estaAutenticado).toBe(true)
    expect(store.usuario).toBe('operador@planta.local')
  })
})
