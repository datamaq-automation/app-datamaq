import { beforeEach, describe, expect, it } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

import { sesionExpirada } from '@/core/types/auth'
import { useAuthStore } from '@/features/auth/stores/authStore'
import { SESION_STORAGE_KEY } from '@/shared/config/constants'

function respuesta(token = 'jwt-token', expiraEn = '2099-01-01T00:00:00Z') {
  return { token, expira_en: expiraEn }
}

describe('core/types/auth — sesionExpirada', () => {
  it('indica sesión vigente y expirada según marca de tiempo', () => {
    const sesion = { token: 't', usuario: 'op', expiraEnMs: 200 }
    expect(sesionExpirada(sesion, 100)).toBe(false)
    expect(sesionExpirada(sesion, 200)).toBe(true)
    expect(sesionExpirada(sesion, 300)).toBe(true)
  })
})

describe('features/auth/stores/authStore', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    localStorage.clear()
  })

  it('inicia sesión y persiste token/usuario/expiraEnMs', () => {
    const store = useAuthStore()
    store.iniciarSesion('operador@planta.local', respuesta())
    expect(store.estaAutenticado).toBe(true)
    expect(store.usuario).toBe('operador@planta.local')
    const crudo = JSON.parse(localStorage.getItem(SESION_STORAGE_KEY) as string)
    expect(crudo.token).toBe('jwt-token')
    expect(crudo.usuario).toBe('operador@planta.local')
    expect(typeof crudo.expiraEnMs).toBe('number')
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

  it('cierra sesión y limpia localStorage', () => {
    const store = useAuthStore()
    store.iniciarSesion('operador', respuesta())
    store.cerrarSesion()
    expect(store.estaAutenticado).toBe(false)
    expect(store.usuario).toBeNull()
    expect(localStorage.getItem(SESION_STORAGE_KEY)).toBeNull()
  })

  it('ignora sesión corrupta en localStorage', () => {
    localStorage.setItem(SESION_STORAGE_KEY, 'no-es-json')
    expect(useAuthStore().estaAutenticado).toBe(false)
  })

  it('ignora sesión con forma inválida', () => {
    localStorage.setItem(SESION_STORAGE_KEY, JSON.stringify({ usuario: 'sin-token' }))
    expect(useAuthStore().estaAutenticado).toBe(false)
  })

  it('ignora sesión con expiraEnMs no numérico', () => {
    localStorage.setItem(
      SESION_STORAGE_KEY,
      JSON.stringify({ token: 't', usuario: 'op', expiraEnMs: 'no-numero' }),
    )
    expect(useAuthStore().estaAutenticado).toBe(false)
  })
})
